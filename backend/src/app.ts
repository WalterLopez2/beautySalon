// Arma la aplicacion de Express a partir de sus dependencias. No abre puertos
// ni se conecta a la base de datos: por eso se puede probar con dobles.

import express, { type Express } from 'express';
import { crearRutasDeLaClienta, type DependenciasDeLaClienta } from './clienta/rutas';
import { crearManejadorDeErrores, rutaNoEncontrada } from './compartido/http/manejadorDeErrores';
import { crearRutasDeLaPagina } from './compartido/http/paginaCompilada';
import { registroDePeticiones, type Medir, type Registrar } from './compartido/http/registroDePeticiones';
import type { EstadoDeSalud } from './compartido/salud/RevisarSalud';
import { cabecerasDeSeguridad } from './compartido/seguridad/cabecerasDeSeguridad';
import { exigirHttps } from './compartido/seguridad/exigirHttps';
import { CookieDeSesion } from './duena/autenticacion/cookieDeSesion';
import { crearRutasDeLaDuena, type DependenciasDeLaDuena } from './duena/rutas';

export interface DependenciasDeLaApp {
  clienta: DependenciasDeLaClienta;
  duena: DependenciasDeLaDuena;
  revisarSalud: { ejecutar(): Promise<EstadoDeSalud> };
}

export interface OpcionesDeLaApp {
  // Cuantos proxies hay delante (hosting, balanceador). Sin esto, detras de un
  // proxy todas las peticiones parecen venir de la misma IP y los limites por
  // IP bloquearian a todo el mundo a la vez.
  proxiesDeConfianza?: number;
  // En produccion: rechaza HTTP plano y le pide al navegador no volver a usarlo.
  soloHttps?: boolean;
  // Carpeta con el build del frontend. Si se da, la API tambien sirve la
  // pagina (un solo servicio en el hosting); sin ella, solo la API.
  carpetaDeLaPagina?: string;
  // Donde escribir una linea por pedido (en produccion, la consola que lee
  // Render). Sin esto no se registra nada: las pruebas quedan en silencio.
  registrar?: Registrar;
  // Reloj para medir cuanto tarda cada pedido; las pruebas lo cambian.
  medir?: Medir;
}

// Coincide con `URL_DE_LA_API` del frontend.
const PREFIJO_DE_LA_API = '/api';

export function crearApp(
  { clienta, duena, revisarSalud }: DependenciasDeLaApp,
  { proxiesDeConfianza = 0, soloHttps = false, carpetaDeLaPagina, registrar, medir }: OpcionesDeLaApp = {},
): Express {
  const app = express();

  app.disable('x-powered-by'); // no anunciar la tecnologia del servidor
  app.set('trust proxy', proxiesDeConfianza);
  // Primero de todo: asi tambien quedan registrados los pedidos rechazados.
  if (registrar) app.use(registroDePeticiones(registrar, medir));
  app.use(cabecerasDeSeguridad({ soloHttps }));

  // El orden importa: la salud va antes de exigir HTTPS (los hostings la
  // revisan por HTTP interno) y HTTPS se exige antes de leer cualquier cuerpo.
  // Sin la base el salon no funciona: 503 y el hosting se entera. El motivo
  // queda fuera de la respuesta (podria mostrar datos de la conexion).
  app.get(`${PREFIJO_DE_LA_API}/salud`, async (_peticion, respuesta) => {
    const estado = await revisarSalud.ejecutar();
    respuesta.set('Cache-Control', 'no-store');
    respuesta.status(estado === 'ok' ? 200 : 503).json({ estado });
  });
  if (soloHttps) app.use(exigirHttps);
  app.use(express.json({ limit: '10kb' })); // ningun pedido legitimo pesa mas
  app.use(PREFIJO_DE_LA_API, crearRutasDeLaClienta(clienta));
  const cookie = new CookieDeSesion({ ruta: `${PREFIJO_DE_LA_API}/panel`, segura: soloHttps });
  app.use(PREFIJO_DE_LA_API, crearRutasDeLaDuena(duena, cookie));

  if (carpetaDeLaPagina) {
    // Primero el 404 de la API: lo que empieza con /api nunca es la pagina.
    app.use(PREFIJO_DE_LA_API, rutaNoEncontrada);
    app.use(crearRutasDeLaPagina(carpetaDeLaPagina));
  }

  app.use(rutaNoEncontrada);
  app.use(crearManejadorDeErrores());
  return app;
}
