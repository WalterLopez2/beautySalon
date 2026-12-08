// Una linea de registro (JSON) por pedido: metodo, ruta, codigo y duracion.
// Alcanza para ver en los logs de Render que falla y que esta lento.
//
// A proposito NO guarda datos personales: ni el cuerpo (telefonos, nombres,
// contrasenas), ni la query, ni las cookies, ni la IP. JSON.stringify escapa
// los saltos de linea, asi que una ruta no puede inventar lineas falsas.

import type { RequestHandler } from 'express';

export type Registrar = (linea: string) => void;
export type Medir = () => number;

// Una ruta legitima del salon no llega ni cerca.
const LARGO_MAXIMO_DE_RUTA = 200;
const RUTA_DE_SALUD = '/api/salud';

export function registroDePeticiones(registrar: Registrar, medir: Medir = () => performance.now()): RequestHandler {
  return (peticion, respuesta, siguiente) => {
    const inicio = medir();
    respuesta.on('finish', () => {
      const ruta = peticion.path.slice(0, LARGO_MAXIMO_DE_RUTA);
      const codigo = respuesta.statusCode;
      // Render revisa la salud a cada rato: solo interesa cuando falla.
      if (ruta === RUTA_DE_SALUD && codigo === 200) return;
      const duracionMs = Math.round(medir() - inicio);
      registrar(JSON.stringify({ metodo: peticion.method, ruta, codigo, duracionMs }));
    });
    siguiente();
  };
}
