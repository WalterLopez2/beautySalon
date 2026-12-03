// Leer y validar el cuerpo de un pedido para agendar una cita. Lo usan la
// ruta publica (la clienta) y la del panel (la duena): las dos piden lo mismo
// y deben rechazarlo igual, con todos los errores juntos.

import { LARGO_MAXIMO } from '../dominio/limitesDeDatos';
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
    servicioId: () => leerIdentificador(solicitud.servicioId, 'servicioId'),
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
