import { describe, expect, it } from 'vitest';
import { prepararLogo, TAMANO_MAXIMO_DEL_LOGO } from '../../src/compartido/dominio/logoDelSalon';
import { DatosInvalidos } from '../../src/compartido/errores';

// Los primeros bytes ("firma") de cada formato, seguidos de relleno.
const relleno = (largo = 32) => new Array<number>(largo).fill(0);
const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...relleno()]);
const JPEG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, ...relleno()]);
const WEBP = Uint8Array.from([...Buffer.from('RIFF'), 0x24, 0, 0, 0, ...Buffer.from('WEBP'), ...relleno()]);
const texto = (contenido: string) => Uint8Array.from(Buffer.from(contenido));

describe('prepararLogo', () => {
  it.each([
    ['PNG', PNG, 'image/png'],
    ['JPEG', JPEG, 'image/jpeg'],
    ['WebP', WEBP, 'image/webp'],
  ])('reconoce un %s por sus primeros bytes', (_formato, bytes, tipo) => {
    expect(prepararLogo(bytes)).toEqual({ tipo, datos: bytes });
  });

  // El tipo sale de los bytes, nunca del nombre del archivo ni de lo que diga
  // el navegador: esos los puede inventar cualquiera.
  it.each([
    ['un SVG (puede llevar JavaScript)', texto('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')],
    ['un HTML renombrado a .png', texto('<html><script>alert(1)</script></html>')],
    ['un GIF', texto('GIF89a................')],
    ['un RIFF que no es WebP (por ejemplo, un audio WAV)', texto('RIFF....WAVEfmt ........')],
    ['un archivo vacio', new Uint8Array()],
  ])('rechaza %s', (_caso, bytes) => {
    expect(() => prepararLogo(bytes)).toThrow(DatosInvalidos);
  });

  it(`acepta hasta ${TAMANO_MAXIMO_DEL_LOGO / 1024} KB, ni un byte mas`, () => {
    const justo = new Uint8Array(TAMANO_MAXIMO_DEL_LOGO);
    justo.set(PNG);
    const demasiado = new Uint8Array(TAMANO_MAXIMO_DEL_LOGO + 1);
    demasiado.set(PNG);

    expect(prepararLogo(justo).tipo).toBe('image/png');
    expect(() => prepararLogo(demasiado)).toThrow(DatosInvalidos);
  });
});
