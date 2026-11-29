// El logo del salon: una sola fila. Lo sirve la pagina publica y lo cambia la
// duena desde el panel.

import type { Consultor } from '../baseDeDatos/baseDeDatos';
import type { DatosDelLogo, LogoDelSalon, TipoDeLogo } from '../dominio/logoDelSalon';

interface FilaDelLogo {
  tipo: TipoDeLogo;
  datos: Uint8Array;
  actualizado_en: Date;
}

export class RepositorioLogo {
  private readonly baseDeDatos: Consultor;

  constructor(baseDeDatos: Consultor) {
    this.baseDeDatos = baseDeDatos;
  }

  // Cuando cambio el logo, sin leer la imagen. null = no hay logo.
  async version(): Promise<string | null> {
    const resultado = await this.baseDeDatos.query<Pick<FilaDelLogo, 'actualizado_en'>>(
      'SELECT actualizado_en FROM logo_salon',
    );
    return resultado.rows[0]?.actualizado_en.toISOString() ?? null;
  }

  async obtener(): Promise<LogoDelSalon | null> {
    const resultado = await this.baseDeDatos.query<FilaDelLogo>('SELECT tipo, datos, actualizado_en FROM logo_salon');
    const fila = resultado.rows[0];
    return fila ? { tipo: fila.tipo, datos: fila.datos, actualizadoEn: fila.actualizado_en.toISOString() } : null;
  }

  // Reemplaza el logo anterior. Devuelve la version nueva.
  async guardar({ tipo, datos }: DatosDelLogo): Promise<string> {
    const resultado = await this.baseDeDatos.query<Pick<FilaDelLogo, 'actualizado_en'>>(
      `INSERT INTO logo_salon (id, tipo, datos)
       VALUES (TRUE, $1, $2)
       ON CONFLICT (id) DO UPDATE
       SET tipo = EXCLUDED.tipo, datos = EXCLUDED.datos, actualizado_en = NOW()
       RETURNING actualizado_en`,
      [tipo, datos],
    );
    return resultado.rows[0].actualizado_en.toISOString();
  }

  async eliminar(): Promise<void> {
    await this.baseDeDatos.query('DELETE FROM logo_salon');
  }
}
