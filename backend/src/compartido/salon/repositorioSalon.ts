// Informacion publica del salon. La lee la pagina de la clienta y la escribe
// la duena desde el panel.

import type { Consultor } from '../baseDeDatos/baseDeDatos';
import type { InformacionDelSalon } from '../dominio/informacionDelSalon';

// El orden de las columnas es el de los parametros ($1, $2...) al guardar.
const CAMPOS = [
  'nombre',
  'marca',
  'eslogan',
  'descripcion',
  'telefono',
  'esencia',
  'direccion',
  'instagram',
  'facebook',
  'tiktok',
] as const satisfies readonly (keyof InformacionDelSalon)[];

const COLUMNAS = CAMPOS.join(', ');
const PARAMETROS = CAMPOS.map((_, posicion) => `$${posicion + 1}`).join(', ');
const ACTUALIZAR = CAMPOS.map((campo) => `${campo} = EXCLUDED.${campo}`).join(',\n           ');

export class RepositorioSalon {
  private readonly baseDeDatos: Consultor;

  constructor(baseDeDatos: Consultor) {
    this.baseDeDatos = baseDeDatos;
  }

  // null = la duena todavia no la llena.
  async obtener(): Promise<InformacionDelSalon | null> {
    const resultado = await this.baseDeDatos.query<InformacionDelSalon>(`SELECT ${COLUMNAS} FROM informacion_salon`);
    return resultado.rows[0] ?? null;
  }

  async guardar(informacion: InformacionDelSalon): Promise<InformacionDelSalon> {
    const resultado = await this.baseDeDatos.query<InformacionDelSalon>(
      `INSERT INTO informacion_salon (id, ${COLUMNAS})
       VALUES (TRUE, ${PARAMETROS})
       ON CONFLICT (id) DO UPDATE
       SET ${ACTUALIZAR}
       RETURNING ${COLUMNAS}`,
      CAMPOS.map((campo) => informacion[campo]),
    );
    return resultado.rows[0];
  }
}
