// Revision de salud: la API esta sana solo si la base de datos responde.
// Render la consulta para dar por bueno un deploy y para reiniciar el
// servicio si se cuelga; por eso no puede quedarse esperando para siempre.
//
// Doble de prueba: la base es un stub de `query` (vi.fn).

import { afterEach, describe, expect, it, vi } from 'vitest';
import { RevisarSalud } from '../../src/compartido/salud/RevisarSalud';

const LIMITE_MS = 5000;

afterEach(() => {
  vi.useRealTimers();
});

describe('RevisarSalud', () => {
  it('esta sana si la base responde a una consulta minima', async () => {
    const query = vi.fn(async () => ({ rows: [], rowCount: 1 }));

    const estado = await new RevisarSalud({ query }, LIMITE_MS).ejecutar();

    expect(estado).toBe('ok');
    expect(query).toHaveBeenCalledWith('SELECT 1');
  });

  it('no esta sana si la base falla', async () => {
    const query = vi.fn(async () => {
      throw new Error('connect ECONNREFUSED');
    });

    expect(await new RevisarSalud({ query }, LIMITE_MS).ejecutar()).toBe('sin-base-de-datos');
  });

  it('no esta sana si la base no contesta a tiempo', async () => {
    vi.useFakeTimers();
    const query = vi.fn(() => new Promise<never>(() => {}));
    let estado: string | undefined;

    void new RevisarSalud({ query }, LIMITE_MS).ejecutar().then((resultado) => {
      estado = resultado;
    });

    await vi.advanceTimersByTimeAsync(LIMITE_MS - 1);
    expect(estado).toBeUndefined();
    await vi.advanceTimersByTimeAsync(1);
    expect(estado).toBe('sin-base-de-datos');
  });

  it('al contestar a tiempo no deja el temporizador corriendo', async () => {
    vi.useFakeTimers();
    const query = vi.fn(async () => ({ rows: [], rowCount: 1 }));

    await new RevisarSalud({ query }, LIMITE_MS).ejecutar();

    expect(vi.getTimerCount()).toBe(0);
  });
});
