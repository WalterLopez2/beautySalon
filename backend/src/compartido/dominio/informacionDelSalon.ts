// Lo que la pagina publica muestra del salon. Lo escribe la duena en "Mi
// salon": ningun nombre, eslogan ni telefono esta en el codigo.

import { DatosInvalidos } from '../errores';
import { prepararUsuario } from './redesSociales';
import { esTelefonoValido, normalizarTelefono, TELEFONO_INVALIDO } from './telefono';

export interface InformacionDelSalon {
  nombre: string;
  marca: string | null; // nombre corto del encabezado
  eslogan: string | null;
  descripcion: string | null;
  telefono: string | null; // WhatsApp al que escriben las clientas
  esencia: string | null; // "Nuestra esencia": quienes son, en sus palabras
  direccion: string | null;
  // Solo el usuario de cada red (sin @ ni enlace).
  instagram: string | null;
  facebook: string | null;
  tiktok: string | null;
}

// Junta los errores de todos los campos, para que el panel los marque de una vez.
export function prepararInformacion(informacion: InformacionDelSalon): InformacionDelSalon {
  const errores: string[] = [];
  const intentar = (preparar: () => string): string | null => {
    try {
      return preparar();
    } catch (error) {
      if (!(error instanceof DatosInvalidos)) throw error;
      errores.push(...error.errores);
      return null;
    }
  };

  const { telefono, instagram, facebook, tiktok } = informacion;
  const preparada: InformacionDelSalon = {
    ...informacion,
    telefono: telefono && intentar(() => prepararTelefono(telefono)),
    instagram: instagram && intentar(() => prepararUsuario('instagram', instagram)),
    facebook: facebook && intentar(() => prepararUsuario('facebook', facebook)),
    tiktok: tiktok && intentar(() => prepararUsuario('tiktok', tiktok)),
  };

  if (errores.length > 0) {
    throw new DatosInvalidos(errores);
  }
  return preparada;
}

function prepararTelefono(telefono: string): string {
  if (!esTelefonoValido(telefono)) {
    throw new DatosInvalidos([TELEFONO_INVALIDO]);
  }
  return normalizarTelefono(telefono);
}
