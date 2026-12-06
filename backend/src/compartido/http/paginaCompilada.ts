// Sirve la pagina compilada (el build de Vite) desde la misma API: un solo
// servicio en el hosting, con un solo proxy delante. Asi la pagina y la API
// comparten dominio (lo pide la cookie de sesion, ADR-002) y la IP real de
// cada clienta llega bien a los limites de intentos.
//
// Se monta DESPUES de las rutas de /api y de su 404: una ruta de la API que no
// existe responde en JSON, nunca con la pagina.

import express, { Router, type RequestHandler } from 'express';
import { join, resolve } from 'node:path';
import { rutaNoEncontrada } from './manejadorDeErrores';

// La CSP completa de la pagina viene en una meta de index.html (la pone el
// build). Una meta no puede impedir que otro sitio meta la pagina en un
// iframe: eso solo se logra con este encabezado. Reemplaza la CSP de la API,
// que con default-src 'none' no dejaria cargar nada.
const SOLO_SIN_IFRAMES = "frame-ancestors 'none'";

const UN_ANIO = '1y';
const SIN_GUARDAR = 'no-cache'; // el navegador pregunta siempre si hay version nueva

export function crearRutasDeLaPagina(carpeta: string): Router {
  const raiz = resolve(carpeta);
  const indice = join(raiz, 'index.html');
  const pagina = Router();

  const encabezadosDeLaPagina: RequestHandler = (_peticion, respuesta, siguiente) => {
    respuesta.set('Content-Security-Policy', SOLO_SIN_IFRAMES);
    siguiente();
  };
  pagina.use(encabezadosDeLaPagina);

  // Archivos con huella en el nombre (index-B5Kg_j_w.js): si cambian, cambia
  // el nombre, asi que se pueden guardar para siempre.
  pagina.use('/assets', express.static(join(raiz, 'assets'), { index: false, maxAge: UN_ANIO, immutable: true }));
  pagina.use('/assets', rutaNoEncontrada);

  // Lo demas de la carpeta (favicon...) y, para cualquier otra ruta, la pagina:
  // /panel y el resto los resuelve React.
  pagina.use(express.static(raiz, { index: false, setHeaders: (respuesta) => respuesta.set('Cache-Control', SIN_GUARDAR) }));
  pagina.get('/{*ruta}', (_peticion, respuesta) => {
    respuesta.set('Cache-Control', SIN_GUARDAR);
    respuesta.sendFile(indice);
  });

  return pagina;
}
