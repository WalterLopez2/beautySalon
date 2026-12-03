// Caso de uso: la duena agenda desde el panel la cita de una clienta que
// llamo por telefono.
//
// Reglas que eligio la duena, distintas de las de la pagina publica:
// - la cita nace confirmada: ya hablo con la clienta;
// - puede ir a cualquier minuto, no solo en los turnos;
// - sin el limite de dias de anticipacion ni el maximo de citas por telefono.
//
// Lo que nunca se permite es igual para las dos: cruzarse con otra cita o con
// una hora bloqueada, el pasado, un dia cerrado o salirse del horario. Todo
// pasa en una transaccion con el dia bloqueado (pasos en `agendamiento`).

import {
  identificarClienta,
  leerConfiguracion,
  leerDiaDeAtencion,
  leerServicioActivo,
  rechazarSiQuedaFueraDelHorario,
  rechazarSiYaPaso,
  registrarCita,
  revisarQueEsteLibre,
  type CitaAgendada,
  type EjecutarEnTransaccion,
} from '../../compartido/citas/agendamiento';
import type { DatosCliente } from '../../compartido/clientes/repositorioClientes';
import { horaAMinutos } from '../../compartido/dominio/citas';
import { momentoEn } from '../../compartido/dominio/horario';
import { esTelefonoValido, normalizarTelefono, TELEFONO_INVALIDO } from '../../compartido/dominio/telefono';
import { DatosInvalidos } from '../../compartido/errores';
import { generarCodigoDeConsulta } from '../../compartido/seguridad/codigosDeConsulta';

export interface SolicitudDeCitaManual {
  servicioId: number;
  fecha: string; // YYYY-MM-DD
  inicio: string; // HH:MM
  contacto: DatosCliente;
}

export interface OpcionesDeAgendarCitaManual {
  reloj?: () => Date;
  generarCodigo?: () => string;
}

export class AgendarCitaManual {
  private readonly enTransaccion: EjecutarEnTransaccion;
  private readonly reloj: () => Date;
  private readonly generarCodigo: () => string;

  constructor(enTransaccion: EjecutarEnTransaccion, opciones: OpcionesDeAgendarCitaManual = {}) {
    this.enTransaccion = enTransaccion;
    this.reloj = opciones.reloj ?? (() => new Date());
    this.generarCodigo = opciones.generarCodigo ?? generarCodigoDeConsulta;
  }

  async ejecutar(solicitud: SolicitudDeCitaManual): Promise<CitaAgendada> {
    if (!esTelefonoValido(solicitud.contacto.telefono)) {
      throw new DatosInvalidos([TELEFONO_INVALIDO]);
    }
    const { fecha } = solicitud;
    const inicioMin = horaAMinutos(solicitud.inicio);

    return this.enTransaccion(async ({ horario, bloqueos, servicios, clientes, citas }) => {
      const configuracion = await leerConfiguracion(horario);
      rechazarSiYaPaso(fecha, inicioMin, momentoEn(configuracion.zonaHoraria, this.reloj()));

      const dia = await leerDiaDeAtencion({ horario, bloqueos }, fecha);
      const servicio = await leerServicioActivo(servicios, solicitud.servicioId);
      const franja = { inicioMin, duracionMin: servicio.duracionMin };
      rechazarSiQuedaFueraDelHorario(franja, dia.horario);
      await revisarQueEsteLibre(citas, fecha, franja, dia.bloqueos);

      // Sin contar citas, pero el telefono igual se bloquea: dos citas de una
      // clienta nueva guardadas a la vez no deben crear dos fichas.
      const telefono = normalizarTelefono(solicitud.contacto.telefono);
      await citas.bloquearTelefono(telefono);
      const clienta = await identificarClienta(clientes, { ...solicitud.contacto, telefono });

      return registrarCita(
        citas,
        { clienta, servicio, fecha, inicioMin, nombreEscrito: solicitud.contacto.nombre, estado: 'confirmada' },
        this.generarCodigo,
      );
    });
  }
}
