// El logo del salon. Recibir archivos de afuera es delicado, asi que el tipo
// se decide por los primeros bytes del archivo (su "firma"), nunca por el
// nombre ni por el Content-Type: esos los puede inventar cualquiera.
//
// Solo PNG, JPEG y WebP. Nunca SVG: es texto y puede llevar JavaScript.

import { DatosInvalidos } from '../errores';

export type TipoDeLogo = 'image/png' | 'image/jpeg' | 'image/webp';

export const TIPOS_DE_LOGO: readonly TipoDeLogo[] = ['image/png', 'image/jpeg', 'image/webp'];

// El mismo tope que la columna en la base.
export const TAMANO_MAXIMO_DEL_LOGO = 300 * 1024;

export interface DatosDelLogo {
  tipo: TipoDeLogo;
  datos: Uint8Array;
}

export interface LogoDelSalon extends DatosDelLogo {
  actualizadoEn: string; // ISO 8601; sirve de version para la cache
}

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG = [0xff, 0xd8, 0xff];
const RIFF = [0x52, 0x49, 0x46, 0x46]; // "RIFF"
const WEBP = [0x57, 0x45, 0x42, 0x50]; // "WEBP", en la posicion 8

const ARCHIVO_NO_PERMITIDO = 'El logo debe ser una imagen PNG, JPEG o WebP.';

export function prepararLogo(datos: Uint8Array): DatosDelLogo {
  if (datos.length > TAMANO_MAXIMO_DEL_LOGO) {
    throw new DatosInvalidos([`El logo puede pesar como maximo ${TAMANO_MAXIMO_DEL_LOGO / 1024} KB.`]);
  }
  const tipo = tipoPorFirma(datos);
  if (!tipo) {
    throw new DatosInvalidos([ARCHIVO_NO_PERMITIDO]);
  }
  return { tipo, datos };
}

function tipoPorFirma(datos: Uint8Array): TipoDeLogo | null {
  if (empiezaCon(datos, PNG)) return 'image/png';
  if (empiezaCon(datos, JPEG)) return 'image/jpeg';
  if (empiezaCon(datos, RIFF) && empiezaCon(datos, WEBP, 8)) return 'image/webp';
  return null;
}

function empiezaCon(datos: Uint8Array, firma: readonly number[], desde = 0): boolean {
  return datos.length >= desde + firma.length && firma.every((byte, posicion) => datos[desde + posicion] === byte);
}
