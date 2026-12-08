// Arma docs/db-export.json (el formato que pide el curso) a partir de lo que
// se leyo del catalogo de PostgreSQL. Es una funcion pura: no toca la base,
// asi se prueba sin una. Solo describe la estructura y cuantas filas hay;
// ningun dato de las clientas sale de la base.

export interface CatalogoDelEsquema {
  // `filas` llega como texto: count(*) es bigint y `pg` lo entrega asi.
  tablas: { tabla: string; filas: string }[];
  columnas: { tabla: string; columna: string; tipo: string; pk: boolean; noNulo: boolean }[];
  indices: { tabla: string; indice: string }[];
  relaciones: { tabla: string; columna: string; tablaReferida: string; columnaReferida: string }[];
  politicas: { tabla: string; politica: string }[];
}

export interface ExportDelEsquema {
  generado_at: string;
  motor: 'postgres';
  tablas: {
    nombre: string;
    filas: number;
    columnas: { nombre: string; tipo: string; pk: boolean; nulo: boolean }[];
    indices: string[];
    relaciones: { columna: string; referencia: string }[];
    politicas_rls: string[];
  }[];
}

export interface RolDeLaBase {
  usuario: string;
  saltaRls: boolean;
  superusuario: boolean;
}

export function armarExportDelEsquema(catalogo: CatalogoDelEsquema, generadoEn: Date): ExportDelEsquema {
  const de = <T extends { tabla: string }>(filas: T[], tabla: string) => filas.filter((fila) => fila.tabla === tabla);

  return {
    generado_at: generadoEn.toISOString(),
    motor: 'postgres',
    tablas: catalogo.tablas.map(({ tabla, filas }) => ({
      nombre: tabla,
      filas: Number(filas),
      columnas: de(catalogo.columnas, tabla).map(({ columna, tipo, pk, noNulo }) => ({
        nombre: columna,
        tipo,
        pk,
        nulo: !noNulo,
      })),
      indices: de(catalogo.indices, tabla).map(({ indice }) => indice),
      relaciones: de(catalogo.relaciones, tabla).map(({ columna, tablaReferida, columnaReferida }) => ({
        columna,
        referencia: `${tablaReferida}.${columnaReferida}`,
      })),
      politicas_rls: de(catalogo.politicas, tabla).map(({ politica }) => politica),
    })),
  };
}

// RLS no frena a un superusuario ni a un usuario con BYPASSRLS: si la API
// entra con uno asi, las politicas estan pero no protegen nada.
export function avisoSobreElRol({ usuario, saltaRls, superusuario }: RolDeLaBase): string | null {
  if (superusuario) return `Atencion: ${usuario} es superusuario. Las politicas existen pero no se le aplican.`;
  if (saltaRls) return `Atencion: ${usuario} tiene BYPASSRLS. Las politicas existen pero no se le aplican.`;
  return null;
}
