// Los pasos que comparte toda forma de agendar una cita: la clienta desde la
// pagina publica y la duena desde el panel. Cada caso de uso decide que
// reglas aplica; aqui vive como se aplica cada una, en un solo lugar.
//
// Todo se llama dentro de una transaccion con el dia bloqueado (ver
// `revisarQueEsteLibre`): asi dos pedidos a la misma hora nunca quedan los dos.

import type { Cliente, DatosCliente } from '../clientes/repositorioClientes';
import { cierraElDia, franjasBloqueadas, type Bloqueo } from '../dominio/bloqueos';
import { franjasSeCruzan, HORA_NO_DISPONIBLE } from '../dominio/citas';
import {
  cabeEnElHorario,
  diaDeLaSemana,
  yaPaso,
  type ConfiguracionDelSalon,
  type HorarioDelDia,
  type MomentoDelSalon,
} from '../dominio/horario';
import { Conflicto, DatosInvalidos, NoEncontrado } from '../errores';
import { hashDeCodigo } from '../seguridad/codigosDeConsulta';
import type { Servicio } from '../servicios/repositorioServicios';
import type { CitaRegistrada, FranjaOcupada, NuevaCita } from './repositorioCitas';

// Lo que llega para agendar, venga de la clienta o de la duena.
export interface SolicitudDeCita {
  servicioId: number;
  fecha: string; // YYYY-MM-DD
  inicio: string; // HH:MM
  contacto: DatosCliente;
}

// Solo lo que agendar necesita de cada repositorio (Interface Segregation):
// en las pruebas basta con implementar estos metodos.
export interface RepositoriosDeAgendamiento {
  horario: {
    obtenerConfiguracion(): Promise<ConfiguracionDelSalon | null>;
    horarioDelDia(diaSemana: number): Promise<HorarioDelDia | null>;
  };
  bloqueos: { delDia(fecha: string): Promise<Bloqueo[]> };
  servicios: { obtenerActivoPorId(id: number): Promise<Servicio | null> };
  clientes: {
    buscarPorTelefono(telefono: string): Promise<Cliente | null>;
    crear(datos: DatosCliente): Promise<Cliente>;
  };
  citas: {
    bloquearDia(fecha: string): Promise<void>;
    bloquearTelefono(telefono: string): Promise<void>;
    ocupadasEl(fecha: string): Promise<FranjaOcupada[]>;
    crear(cita: NuevaCita): Promise<CitaRegistrada>;
    contarVigentesPorTelefono(telefono: string, desdeFecha: string): Promise<number>;
  };
}

export type EjecutarEnTransaccion = <T>(
  trabajo: (repositorios: RepositoriosDeAgendamiento) => Promise<T>,
) => Promise<T>;

// El codigo se entrega UNA sola vez, al agendar: en la base solo queda su hash.
export interface CitaAgendada {
  cita: CitaRegistrada;
  codigoDeConsulta: string;
}

// Lo que el dia permite: su horario y lo que la duena bloqueo.
export interface DiaDeAtencion {
  horario: HorarioDelDia;
  bloqueos: Bloqueo[];
}

export const SALON_SIN_CONFIGURAR = 'El salon todavia no tiene su horario configurado. Intenta mas tarde.';

export async function leerConfiguracion(
  horario: RepositoriosDeAgendamiento['horario'],
): Promise<ConfiguracionDelSalon> {
  const configuracion = await horario.obtenerConfiguracion();
  if (!configuracion) {
    throw new Conflicto(SALON_SIN_CONFIGURAR);
  }
  return configuracion;
}

export function rechazarSiYaPaso(fecha: string, inicioMin: number, ahora: MomentoDelSalon): void {
  if (yaPaso(fecha, inicioMin, ahora)) {
    throw new DatosInvalidos(['La fecha y hora de la cita ya pasaron.']);
  }
}

// El horario del dia, si el salon atiende y la duena no lo cerro completo.
export async function leerDiaDeAtencion(
  { horario, bloqueos }: Pick<RepositoriosDeAgendamiento, 'horario' | 'bloqueos'>,
  fecha: string,
): Promise<DiaDeAtencion> {
  const horarioDelDia = await horario.horarioDelDia(diaDeLaSemana(fecha));
  const bloqueosDelDia = await bloqueos.delDia(fecha);
  if (!horarioDelDia || cierraElDia(bloqueosDelDia)) {
    throw new DatosInvalidos(['El salon no atiende ese dia.']);
  }
  return { horario: horarioDelDia, bloqueos: bloqueosDelDia };
}

export async function leerServicioActivo(
  servicios: RepositoriosDeAgendamiento['servicios'],
  servicioId: number,
): Promise<Servicio> {
  const servicio = await servicios.obtenerActivoPorId(servicioId);
  if (!servicio) {
    throw new NoEncontrado('El servicio elegido no existe o ya no esta disponible.');
  }
  return servicio;
}

export function rechazarSiQuedaFueraDelHorario(franja: FranjaOcupada, horarioDelDia: HorarioDelDia): void {
  if (!cabeEnElHorario(franja.inicioMin, franja.duracionMin, horarioDelDia)) {
    throw new DatosInvalidos(['Esa hora queda fuera del horario de atencion del salon.']);
  }
}

// Bloquea el dia y revisa que la franja no se cruce con otra cita ni con
// las horas que bloqueo la duena (cuentan igual que las ocupadas).
export async function revisarQueEsteLibre(
  citas: RepositoriosDeAgendamiento['citas'],
  fecha: string,
  franja: FranjaOcupada,
  bloqueosDelDia: Bloqueo[],
): Promise<void> {
  await citas.bloquearDia(fecha);
  const noDisponibles = [...(await citas.ocupadasEl(fecha)), ...franjasBloqueadas(bloqueosDelDia)];
  if (noDisponibles.some((ocupada) => franjasSeCruzan(ocupada, franja))) {
    throw new Conflicto(HORA_NO_DISPONIBLE);
  }
}

// La clienta se reconoce por su telefono: si ya vino antes, se usa su
// registro y su historial sigue completo; si no, se crea.
export async function identificarClienta(
  clientes: RepositoriosDeAgendamiento['clientes'],
  contacto: DatosCliente, // con el telefono ya normalizado
): Promise<Cliente> {
  const existente = await clientes.buscarPorTelefono(contacto.telefono);
  return existente ?? clientes.crear(contacto);
}

export interface DatosParaRegistrar {
  clienta: Cliente;
  servicio: Servicio;
  fecha: string;
  inicioMin: number;
  nombreEscrito: string;
  estado?: NuevaCita['estado']; // sin estado nace pendiente
}

// Guarda la cita con el hash de un codigo nuevo y devuelve el codigo, que no
// se vuelve a poder leer.
export async function registrarCita(
  citas: RepositoriosDeAgendamiento['citas'],
  { clienta, servicio, fecha, inicioMin, nombreEscrito, estado }: DatosParaRegistrar,
  generarCodigo: () => string,
): Promise<CitaAgendada> {
  const codigoDeConsulta = generarCodigo();
  const cita = await citas.crear({
    clienteId: clienta.id,
    servicioId: servicio.id,
    fecha,
    inicioMin,
    duracionMin: servicio.duracionMin,
    precio: servicio.precio,
    nombreEscrito,
    codigoHash: hashDeCodigo(codigoDeConsulta),
    ...(estado && { estado }),
  });
  return { cita, codigoDeConsulta };
}
