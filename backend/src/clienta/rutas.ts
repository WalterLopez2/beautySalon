// Rutas publicas (sin inicio de sesion) que usa la pagina de la clienta.
// Cada ruta hace solo tres cosas: leer la entrada, llamar al dominio y
// responder. Express 5 pasa los errores de las funciones async al manejador.

import { Router, type Request } from 'express';
import { aCitaDTO } from '../compartido/citas/presentacion';
import type { CitaRegistrada } from '../compartido/citas/repositorioCitas';
import type { ConfiguracionDelSalon } from '../compartido/dominio/horario';
import { LARGO_MAXIMO } from '../compartido/dominio/limitesDeDatos';
import type { LogoDelSalon } from '../compartido/dominio/logoDelSalon';
import { esTelefonoValido, normalizarTelefono, TELEFONO_INVALIDO } from '../compartido/dominio/telefono';
import { DatosInvalidos, NoEncontrado } from '../compartido/errores';
import {
  leerCampos,
  leerCorreoOpcional,
  leerFecha,
  leerHora,
  leerIdentificador,
  leerObjeto,
  leerTexto,
} from '../compartido/http/entrada';
import { sinCache } from '../compartido/seguridad/cabecerasDeSeguridad';
import { hashDeCodigo } from '../compartido/seguridad/codigosDeConsulta';
import type { LimitadorPorIp } from '../compartido/seguridad/LimitadorPorIp';
import type { Servicio } from '../compartido/servicios/repositorioServicios';
import type { CitaAgendada, SolicitudDeCita } from './AgendarCita';
import type { SalonPublico } from './ConsultarSalon';
import { aAgendaPublica, type AgendaDelDiaPublica } from './presentacion';

// Una version del logo nunca cambia: si la duena sube otro, cambia la direccion.
const CACHE_DE_UNA_VERSION = 'public, max-age=31536000, immutable';

export interface DependenciasDeLaClienta {
  consultarAgenda: { ejecutar(fecha: string): Promise<AgendaDelDiaPublica> };
  consultarSalon: { ejecutar(): Promise<SalonPublico> };
  horario: { obtenerConfiguracion(): Promise<ConfiguracionDelSalon | null> };
  servicios: { listarActivos(): Promise<Servicio[]> };
  logo: { obtener(): Promise<LogoDelSalon | null> };
  citas: { listarPorTelefonoYCodigo(telefono: string, codigoHash: string): Promise<CitaRegistrada[]> };
  agendarCita: { ejecutar(solicitud: SolicitudDeCita): Promise<CitaAgendada> };
  limites: {
    agendar: LimitadorPorIp;
    agendarPorFecha: LimitadorPorIp;
    consultarHistorial: LimitadorPorIp;
  };
}

interface ConsultaDeHistorial {
  telefono: string;
  codigo: string;
}

export function crearRutasDeLaClienta(dependencias: DependenciasDeLaClienta): Router {
  const { consultarAgenda, consultarSalon, horario, servicios, logo, citas, agendarCita, limites } = dependencias;
  const rutas = Router();
  // Todo lo de /citas es privado o cambia a cada momento (codigo, citas, horas).
  rutas.use('/citas', sinCache);

  // Sin cache: lo que la duena cambia en el panel se ve al recargar.
  rutas.get('/salon', sinCache, async (_peticion, respuesta) => {
    respuesta.json(await consultarSalon.ejecutar());
  });

  // La imagen del logo. La pagina la pide con ?v=<version> (la que da GET
  // /salon): esa direccion cambia cuando cambia el logo, asi que el navegador
  // la puede guardar para siempre. Sin la version correcta, no se guarda.
  rutas.get('/salon/logo', async (peticion, respuesta) => {
    const guardado = await logo.obtener();
    if (!guardado) {
      throw new NoEncontrado('El salon no tiene logo.');
    }
    const esLaVersionActual = peticion.query.v === guardado.actualizadoEn;
    respuesta.set('Content-Type', guardado.tipo); // el que salio de la firma, no el que dijo el navegador
    respuesta.set('Cache-Control', esLaVersionActual ? CACHE_DE_UNA_VERSION : 'no-cache');
    respuesta.send(Buffer.from(guardado.datos));
  });

  rutas.get('/servicios', async (_peticion, respuesta) => {
    respuesta.json(await servicios.listarActivos());
  });

  rutas.get('/citas/agenda', async (peticion, respuesta) => {
    const fecha = leerFecha(peticion.query.fecha, 'fecha');
    respuesta.json(aAgendaPublica(await consultarAgenda.ejecutar(fecha)));
  });

  rutas.post('/citas', async (peticion, respuesta) => {
    const ip = ipDe(peticion);
    limites.agendar.consumir(ip);
    const solicitud = leerSolicitudDeCita(peticion.body);
    const configuracion = await horario.obtenerConfiguracion();
    // Sin configurar no hay tope que aplicar: AgendarCita igual lo rechaza.
    limites.agendarPorFecha.consumir(ip, solicitud.fecha, configuracion?.citasPorConexionAlDia);
    const { cita, codigoDeConsulta } = await agendarCita.ejecutar(solicitud).catch((error: unknown) => {
      limites.agendarPorFecha.devolver(ip, solicitud.fecha); // el cupo del dia es para citas hechas
      throw error;
    });
    // Unica vez que el codigo sale del servidor: la clienta debe guardarlo.
    respuesta.status(201).json({ ...aCitaDTO(cita), codigoDeConsulta });
  });

  // POST y no GET: el telefono y el codigo no deben quedar en la URL, que
  // termina en historiales del navegador y en logs de servidores.
  rutas.post('/citas/consulta', async (peticion, respuesta) => {
    limites.consultarHistorial.consumir(ipDe(peticion));
    const { telefono, codigo } = leerConsultaDeHistorial(peticion.body);
    const historial = await citas.listarPorTelefonoYCodigo(normalizarTelefono(telefono), hashDeCodigo(codigo));
    respuesta.json(historial.map(aCitaDTO));
  });

  return rutas;
}

// Con `trust proxy` configurado, Express ya resuelve la IP real del cliente.
function ipDe(peticion: Request): string {
  return peticion.ip ?? 'desconocida';
}

function leerSolicitudDeCita(cuerpo: unknown): SolicitudDeCita {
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

function leerConsultaDeHistorial(cuerpo: unknown): ConsultaDeHistorial {
  const datos = leerObjeto(cuerpo, 'la consulta');
  const consulta = leerCampos<ConsultaDeHistorial>({
    telefono: () => leerTexto(datos.telefono, 'telefono', LARGO_MAXIMO.telefono),
    codigo: () => leerTexto(datos.codigo, 'codigo', LARGO_MAXIMO.codigo),
  });
  if (!esTelefonoValido(consulta.telefono)) {
    throw new DatosInvalidos([TELEFONO_INVALIDO]);
  }
  return consulta;
}
