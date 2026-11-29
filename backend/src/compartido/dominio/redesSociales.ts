// Las redes del salon se guardan como el usuario, no como enlace. La pagina
// arma el enlace con el dominio fijo de cada red: asi nadie puede mandar a las
// clientas a otro sitio ni guardar un "javascript:".

import { DatosInvalidos } from '../errores';

export type RedSocial = 'instagram' | 'facebook' | 'tiktok';

// El largo maximo de usuario que acepta cada red (igual que en la base).
export const LARGO_DE_USUARIO: Record<RedSocial, number> = {
  instagram: 30,
  facebook: 50,
  tiktok: 24,
};

const NOMBRE_DE_LA_RED: Record<RedSocial, string> = {
  instagram: 'Instagram',
  facebook: 'Facebook',
  tiktok: 'TikTok',
};

const CARACTERES_DE_USUARIO = /^[A-Za-z0-9._]+$/;

// La duena puede escribirlo con @, como lo ve en la aplicacion.
export function prepararUsuario(red: RedSocial, usuario: string): string {
  const sinArroba = usuario.startsWith('@') ? usuario.slice(1) : usuario;
  if (!CARACTERES_DE_USUARIO.test(sinArroba) || sinArroba.length > LARGO_DE_USUARIO[red]) {
    throw new DatosInvalidos([
      `El usuario de ${NOMBRE_DE_LA_RED[red]} solo puede tener letras, numeros, punto y guion bajo ` +
        `(maximo ${LARGO_DE_USUARIO[red]}). Escribe solo el usuario, sin el enlace.`,
    ]);
  }
  return sinArroba;
}
