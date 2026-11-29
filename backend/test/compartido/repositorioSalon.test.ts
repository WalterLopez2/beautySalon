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
};

// Doble de prueba: la base de datos es un stub que devuelve la fila guardada
// y un spy (vi.fn) que registra el SQL y los parametros que recibio.
function crearBaseDeDatos() {
  const query = vi.fn(async (_sql: string, _parametros?: unknown[]) => ({ rows: [informacion], rowCount: 1 }));
  return { baseDeDatos: { query } as Consultor, query };
}

describe('RepositorioSalon', () => {
  it('lee la esencia junto con el resto de la informacion', async () => {
    // Arrange
    const { baseDeDatos, query } = crearBaseDeDatos();

    // Act
    await new RepositorioSalon(baseDeDatos).obtener();

    // Assert
    expect(query.mock.calls[0][0]).toContain('esencia');
  });

  it('guarda la esencia como un parametro, nunca pegada al SQL', async () => {
    // Arrange
    const { baseDeDatos, query } = crearBaseDeDatos();

    // Act
    await new RepositorioSalon(baseDeDatos).guardar(informacion);

    // Assert
    const [sql, parametros] = query.mock.calls[0];
    expect(sql).toContain('esencia = EXCLUDED.esencia');
    expect(sql).not.toContain(informacion.esencia);
    expect(parametros).toContain(informacion.esencia);
  });
});
