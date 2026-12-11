// Leer y validar el cuerpo de un pedido para agendar una cita. Lo usan la
// ruta publica (la clienta) y la del panel (la duena): las dos piden lo mismo
// y deben rechazarlo igual, con todos los errores juntos.

import { MAX_SERVICIOS_POR_CITA_TOPE } from '../dominio/horario';
import { LARGO_MAXIMO } from '../dominio/limitesDeDatos';
import { DatosInvalidos } from '../errores';
import {
  leerCampos,
  leerCorreoOpcional,
  leerFecha,
  leerHora,
  leerIdentificador,
  leerObjeto,
  leerTexto,
} from '../http/entrada';
import type { SolicitudDeCita } from './agendamiento';

export function leerSolicitudDeCita(cuerpo: unknown): SolicitudDeCita {
  const solicitud = leerObjeto(cuerpo, 'la cita');

  return leerCampos<SolicitudDeCita>({
    servicioIds: () => leerServicios(solicitud.servicioIds, solicitud.servicioId),
    fecha: () => leerFecha(solicitud.fecha, 'fecha'),
    inicio: () => leerHora(solicitud.inicio, 'inicio'),
    contacto: () => {
      const contacto = leerObjeto(solicitud.contacto, 'contacto');
      return leerCampos({
        nombre: () => leerTexto(contacto.nombre, 'nombre', LARGO_MAXIMO.nombre),
        telefono: () => leerTexto(contacto.telefono, 'telefono', LARGO_MAXIMO.telefono),
        correo: () => leerCorreoOpcional(contacto.correo, 'correo'),
      });
    },
  });
}

// La lista de servicios en el orden elegido. Un solo `servicioId` es como lo
// pedia la pagina antes de poder juntar servicios: se sigue aceptando.
function leerServicios(lista: unknown, unSoloServicio: unknown): number[] {
  if (lista === undefined && unSoloServicio !== undefined) {
    return [leerIdentificador(unSoloServicio, 'servicioId')];
  }
  if (!Array.isArray(lista) || lista.length === 0) {
    throw new DatosInvalidos(['Elige al menos un servicio.']);
  }
  if (lista.length > MAX_SERVICIOS_POR_CITA_TOPE) {
    throw new DatosInvalidos([`Una cita puede tener como maximo ${MAX_SERVICIOS_POR_CITA_TOPE} servicios.`]);
  }
  const servicioIds = lista.map((valor) => leerIdentificador(valor, 'servicioIds'));
  if (new Set(servicioIds).size !== servicioIds.length) {
    throw new DatosInvalidos(['No se puede elegir el mismo servicio dos veces en una cita.']);
  }
  return servicioIds;
}
