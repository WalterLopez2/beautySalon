import { describe, expect, it, vi } from 'vitest';
import type { Consultor } from '../../src/compartido/baseDeDatos/baseDeDatos';
import { RepositorioCitas, type NuevaCita } from '../../src/compartido/citas/repositorioCitas';
import { Conflicto } from '../../src/compartido/errores';

// Agendar no comprueba de quien es el telefono, asi que un codigo solo puede
// dar acceso a la cita con la que se entrego, nunca a las demas de ese telefono.
// Estas pruebas no usan PostgreSQL: revisan la condicion que se le manda.
describe('RepositorioCitas: consulta publica con telefono y codigo', () => {
  async function consultaEnviada() {
    const query = vi.fn(async (_sql: string, _valores?: unknown[]) => ({ rows: [], rowCount: 0 }));
    await new RepositorioCitas({ query } as Consultor).listarPorTelefonoYCodigo('99990000', 'hash-del-codigo');

    const [sql, valores] = query.mock.calls[0];
    // La condicion de afuera: la lista de servicios tiene su propio WHERE adentro.
    return { condicion: sql.replace(/\s+/g, ' ').split(' WHERE ').at(-1) ?? '', valores };
  }

  it('el codigo tiene que ser el de la misma cita que se devuelve', async () => {
    const { condicion } = await consultaEnviada();

    expect(condicion).toMatch(/^cl\.telefono = \$1 AND c\.codigo_hash = \$2 ORDER BY/);
  });

  it('el telefono y el hash viajan como parametros, no dentro del SQL', async () => {
    const { condicion, valores } = await consultaEnviada();

    expect(valores).toEqual(['99990000', 'hash-del-codigo']);
    expect(condicion).not.toContain('99990000');
  });
});

describe('RepositorioCitas: la base rechaza un cruce', () => {
  function repositorioQueFallaCon(code: string) {
    const query = vi.fn(async () => {
      throw Object.assign(new Error('rechazado por PostgreSQL'), { code });
    });
    return new RepositorioCitas({ query } as unknown as Consultor);
  }
  const nueva = { fecha: '2026-12-01', inicioMin: 600, duracionMin: 60, servicios: [{ servicioId: 1, duracionMin: 60, precio: 250 }] } as NuevaCita;

  it('lo explica como hora ocupada (409), no como error del servidor', async () => {
    await expect(repositorioQueFallaCon('23P01').crear(nueva)).rejects.toBeInstanceOf(Conflicto);
  });

  it('otros errores de la base no se disfrazan', async () => {
    await expect(repositorioQueFallaCon('42P01').crear(nueva)).rejects.toThrow('rechazado por PostgreSQL');
  });
});

describe('RepositorioCitas: estado con que nace la cita', () => {
  // Solo interesa el INSERT: la lectura de la cita creada no encuentra nada.
  async function estadoInsertado(cambios: Partial<NuevaCita>) {
    const query = vi.fn(async (_sql: string, _valores?: unknown[]) => ({ rows: [{ id: 1 }], rowCount: 1 }));
    const nueva = { clienteId: 7, fecha: '2026-12-01', inicioMin: 600, duracionMin: 60, precio: 250, servicios: [{ servicioId: 1, duracionMin: 60, precio: 250 }], nombreEscrito: 'Ana', codigoHash: 'hash', ...cambios } as NuevaCita;
    await new RepositorioCitas({ query } as Consultor).crear(nueva).catch(() => {});

    const [sql, valores] = query.mock.calls[0];
    const columnas = /\(([^)]+)\)\s*VALUES/.exec(sql)![1].split(',').map((columna) => columna.trim());
    return valores![columnas.indexOf('estado')];
  }

  it('la que pide la clienta nace pendiente', async () => {
    expect(await estadoInsertado({})).toBe('pendiente');
  });

  it('la que agenda la duena nace confirmada', async () => {
    expect(await estadoInsertado({ estado: 'confirmada' })).toBe('confirmada');
  });
});

describe('RepositorioCitas: varios servicios en una cita', () => {
  const nueva: NuevaCita = {
    clienteId: 7,
    fecha: '2026-12-01',
    inicioMin: 600,
    duracionMin: 135,
    precio: 550,
    servicios: [
      { servicioId: 2, duracionMin: 75, precio: 300 },
      { servicioId: 1, duracionMin: 60, precio: 250 },
    ],
    nombreEscrito: 'Ana',
    codigoHash: 'hash',
  };

  async function consultasAlCrear() {
    const query = vi.fn(async (_sql: string, _valores?: unknown[]) => ({ rows: [{ id: 41 }], rowCount: 1 }));
    await new RepositorioCitas({ query } as Consultor).crear(nueva).catch(() => {});
    return query.mock.calls.map(([sql, valores]) => ({ sql: sql.replace(/\s+/g, ' '), valores }));
  }

  it('la cita guarda la duracion y el precio total, y el primer servicio como principal', async () => {
    const [insertCita] = await consultasAlCrear();
    const columnas = /\(([^)]+)\) VALUES/.exec(insertCita.sql)![1].split(',').map((columna) => columna.trim());
    const valor = (columna: string) => insertCita.valores![columnas.indexOf(columna)];

    expect(insertCita.sql).toMatch(/^ ?INSERT INTO citas /);
    expect([valor('servicio_id'), valor('duracion_min'), valor('precio')]).toEqual([2, 135, 550]);
  });

  it('guarda cada servicio de la cita, en orden, con su precio y duracion de hoy', async () => {
    const consultas = await consultasAlCrear();
    const insertServicios = consultas.find((consulta) => consulta.sql.includes('INSERT INTO cita_servicios'));

    expect(insertServicios?.valores).toEqual([41, [2, 1], [300, 250], [75, 60]]);
  });

  it('lee los servicios de cada cita y los junta en el nombre', async () => {
    const fila = {
      id: 41, servicio_id: 2, fecha: '2026-12-01', inicio_min: 600, duracion_min: 135, estado: 'pendiente', precio: '550.00',
      nombre_escrito: 'Ana', cliente_id: 7, cliente_nombre: 'Ana', cliente_telefono: '99990000', cliente_correo: null,
      servicios: [
        { id: 2, nombre: 'Pedicure', duracionMin: 75, precio: 300 },
        { id: 1, nombre: 'Manicura', duracionMin: 60, precio: '250.00' },
      ],
    };
    const query = vi.fn(async () => ({ rows: [fila], rowCount: 1 }));

    const [cita] = await new RepositorioCitas({ query } as unknown as Consultor).listarPendientes();

    expect(cita.servicioNombre).toBe('Pedicure + Manicura');
    expect(cita.servicios).toEqual([
      { id: 2, nombre: 'Pedicure', duracionMin: 75, precio: 300 },
      { id: 1, nombre: 'Manicura', duracionMin: 60, precio: 250 },
    ]);
  });
});
