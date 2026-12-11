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
  servicioIds: number[]; // en el orden elegido: se hacen seguidos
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

// Todos o ninguno: si uno ya no existe, no se agenda nada.
export async function leerServiciosActivos(
  servicios: RepositoriosDeAgendamiento['servicios'],
  servicioIds: number[],
): Promise<Servicio[]> {
  const elegidos: Servicio[] = [];
  for (const id of servicioIds) {
    const servicio = await servicios.obtenerActivoPorId(id);
    if (!servicio) {
      throw new NoEncontrado(
        servicioIds.length === 1
          ? 'El servicio elegido no existe o ya no esta disponible.'
          : 'Uno de los servicios elegidos no existe o ya no esta disponible.',
      );
    }
    elegidos.push(servicio);
  }
  return elegidos;
}

// Los servicios van seguidos: la cita ocupa la suma de sus duraciones.
export function franjaDeLosServicios(inicioMin: number, servicios: Servicio[]): FranjaOcupada {
  return { inicioMin, duracionMin: sumar(servicios.map((servicio) => servicio.duracionMin)) };
}

// El maximo de servicios por cita lo pone la duena para la pagina publica.
export function rechazarSiSonDemasiados(cantidad: number, maximo: number): void {
  if (cantidad > maximo) {
    throw new DatosInvalidos([
      maximo === 1
        ? 'Solo se puede elegir un servicio por cita.'
        : `Solo se pueden elegir hasta ${maximo} servicios por cita.`,
    ]);
  }
}

function sumar(valores: number[]): number {
  return valores.reduce((total, valor) => total + valor, 0);
}

// En centavos, como guarda NUMERIC(10, 2): 0.1 + 0.2 no deja decimales de mas.
function sumarPrecios(servicios: Servicio[]): number {
  return Math.round(sumar(servicios.map((servicio) => servicio.precio * 100))) / 100;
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
  servicios: Servicio[]; // en orden
  fecha: string;
  inicioMin: number;
  nombreEscrito: string;
  estado?: NuevaCita['estado']; // sin estado nace pendiente
}

// Guarda la cita con el hash de un codigo nuevo y devuelve el codigo, que no
// se vuelve a poder leer.
export async function registrarCita(
  citas: RepositoriosDeAgendamiento['citas'],
  { clienta, servicios, fecha, inicioMin, nombreEscrito, estado }: DatosParaRegistrar,
  generarCodigo: () => string,
): Promise<CitaAgendada> {
  const codigoDeConsulta = generarCodigo();
  const cita = await citas.crear({
    clienteId: clienta.id,
    fecha,
    inicioMin,
    duracionMin: franjaDeLosServicios(inicioMin, servicios).duracionMin,
    precio: sumarPrecios(servicios),
    servicios: servicios.map(({ id, duracionMin, precio }) => ({ servicioId: id, duracionMin, precio })),
    nombreEscrito,
    codigoHash: hashDeCodigo(codigoDeConsulta),
    ...(estado && { estado }),
  });
  return { cita, codigoDeConsulta };
}
