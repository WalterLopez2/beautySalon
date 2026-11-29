import { describe, expect, it, vi } from 'vitest';
import type { Consultor } from '../../src/compartido/baseDeDatos/baseDeDatos';
import type { InformacionDelSalon } from '../../src/compartido/dominio/informacionDelSalon';
import { RepositorioSalon } from '../../src/compartido/salon/repositorioSalon';

const informacion: InformacionDelSalon = {
  nombre: 'Salon de prueba',
  marca: null,
  eslogan: null,
  descripcion: null,
  telefono: null,
  esencia: 'Empezamos en la sala de la casa y hoy atendemos a todo Chamelecon.',
  direccion: 'Colonia Los Alamos, frente a la pulperia',
  instagram: 'salon.delmy',
  facebook: 'SalonDelmy',
  tiktok: 'salon_delmy',
};

const COLUMNAS_NUEVAS = ['esencia', 'direccion', 'instagram', 'facebook', 'tiktok'] as const;

// Doble de prueba: la base de datos es un stub que devuelve la fila guardada
// y un spy (vi.fn) que registra el SQL y los parametros que recibio.
function crearBaseDeDatos() {
  const query = vi.fn(async (_sql: string, _parametros?: unknown[]) => ({ rows: [informacion], rowCount: 1 }));
  return { baseDeDatos: { query } as Consultor, query };
}

describe('RepositorioSalon', () => {
  it.each(COLUMNAS_NUEVAS)('lee %s junto con el resto de la informacion', async (columna) => {
    // Arrange
    const { baseDeDatos, query } = crearBaseDeDatos();

    // Act
    await new RepositorioSalon(baseDeDatos).obtener();

    // Assert
    expect(query.mock.calls[0][0]).toContain(columna);
  });

  it.each(COLUMNAS_NUEVAS)('guarda %s como un parametro, nunca pegado al SQL', async (columna) => {
    // Arrange
    const { baseDeDatos, query } = crearBaseDeDatos();

    // Act
    await new RepositorioSalon(baseDeDatos).guardar(informacion);

    // Assert
    const [sql, parametros] = query.mock.calls[0];
    expect(sql).toContain(`${columna} = EXCLUDED.${columna}`);
    expect(sql).not.toContain(informacion[columna]);
    expect(parametros).toContain(informacion[columna]);
  });
});
