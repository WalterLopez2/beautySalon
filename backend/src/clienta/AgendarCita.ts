// Caso de uso: una clienta pide una cita desde la pagina publica.
//
// Todo pasa dentro de una transaccion con el dia bloqueado: revisar que la
// hora este libre y guardar la cita es un solo paso. Asi dos clientas que
// eligen la misma hora al mismo tiempo nunca quedan las dos agendadas.
//
// El horario, el intervalo de turnos y la zona horaria salen de la
// configuracion que la duena guardo en el panel; aqui no hay nada fijo.
// Los pasos comunes con la cita que agenda la duena viven en `agendamiento`.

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
} from '../compartido/citas/agendamiento';
import type { DatosCliente } from '../compartido/clientes/repositorioClientes';
import { horaAMinutos } from '../compartido/dominio/citas';
import { esDemasiadoLejos, momentoEn, respetaElIntervalo } from '../compartido/dominio/horario';
import { esTelefonoValido, normalizarTelefono, TELEFONO_INVALIDO } from '../compartido/dominio/telefono';
import { Conflicto, DatosInvalidos } from '../compartido/errores';
import { generarCodigoDeConsulta } from '../compartido/seguridad/codigosDeConsulta';

export {
  type CitaAgendada,
  type EjecutarEnTransaccion,
  type RepositoriosDeAgendamiento,
} from '../compartido/citas/agendamiento';

export interface SolicitudDeCita {
  servicioId: number;
  fecha: string; // YYYY-MM-DD
  inicio: string; // HH:MM
  contacto: DatosCliente;
}

// No dice cuantas citas hay ni que el problema es el telefono: quien escribe
// un telefono ajeno no tiene por que enterarse de eso.
const NO_SE_PUEDE_AGENDAR_EN_LINEA =
  'No pudimos agendar en linea con esos datos. Comunicate con el salon para reservar.';

export interface OpcionesDeAgendarCita {
  reloj?: () => Date;
  generarCodigo?: () => string;
}

export class AgendarCita {
  private readonly enTransaccion: EjecutarEnTransaccion;
  private readonly reloj: () => Date;
  private readonly generarCodigo: () => string;

  constructor(enTransaccion: EjecutarEnTransaccion, opciones: OpcionesDeAgendarCita = {}) {
    this.enTransaccion = enTransaccion;
    this.reloj = opciones.reloj ?? (() => new Date());
    this.generarCodigo = opciones.generarCodigo ?? generarCodigoDeConsulta;
  }

  async ejecutar(solicitud: SolicitudDeCita): Promise<CitaAgendada> {
    if (!esTelefonoValido(solicitud.contacto.telefono)) {
      throw new DatosInvalidos([TELEFONO_INVALIDO]);
    }
    const { fecha } = solicitud;
    const inicioMin = horaAMinutos(solicitud.inicio);

    return this.enTransaccion(async ({ horario, bloqueos, servicios, clientes, citas }) => {
      const configuracion = await leerConfiguracion(horario);
      const ahora = momentoEn(configuracion.zonaHoraria, this.reloj());
      rechazarSiYaPaso(fecha, inicioMin, ahora);
      const { diasDeAnticipacion } = configuracion;
      if (esDemasiadoLejos(fecha, ahora, diasDeAnticipacion)) {
        throw new DatosInvalidos([`Solo se puede agendar hasta con ${diasDeAnticipacion} dias de anticipacion.`]);
      }

      const dia = await leerDiaDeAtencion({ horario, bloqueos }, fecha);
      const servicio = await leerServicioActivo(servicios, solicitud.servicioId);

      // La clienta solo puede elegir los turnos que ofrece el salon.
      const franja = { inicioMin, duracionMin: servicio.duracionMin };
      rechazarSiQuedaFueraDelHorario(franja, dia.horario);
      if (!respetaElIntervalo(franja.inicioMin, dia.horario, configuracion.intervaloMin)) {
        throw new DatosInvalidos(['Esa hora no coincide con los turnos que ofrece el salon.']);
      }

      await revisarQueEsteLibre(citas, fecha, franja, dia.bloqueos);

      const telefono = normalizarTelefono(solicitud.contacto.telefono);
      // Desde aqui, contar y crear la ficha de ese telefono es un solo paso.
      await citas.bloquearTelefono(telefono);
      const vigentes = await citas.contarVigentesPorTelefono(telefono, ahora.fecha);
      if (vigentes >= configuracion.maxCitasPendientes) {
        throw new Conflicto(NO_SE_PUEDE_AGENDAR_EN_LINEA);
      }

      const clienta = await identificarClienta(clientes, { ...solicitud.contacto, telefono });
      return registrarCita(
        citas,
        { clienta, servicio, fecha, inicioMin, nombreEscrito: solicitud.contacto.nombre },
        this.generarCodigo,
      );
    });
  }
}
