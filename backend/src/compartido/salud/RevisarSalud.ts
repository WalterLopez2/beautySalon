// Caso de uso: la API esta sana solo si la base de datos responde.
// Render lo consulta para dar por bueno un deploy y para reiniciar el servicio
// si se cuelga, asi que nunca espera mas que `limiteMs`.

import type { Consultor } from '../baseDeDatos/baseDeDatos';

export type EstadoDeSalud = 'ok' | 'sin-base-de-datos';

// Neon apaga la base cuando nadie la usa; despertarla tarda menos de un segundo.
const LIMITE_POR_DEFECTO_MS = 5000;

export class RevisarSalud {
  private readonly baseDeDatos: Pick<Consultor, 'query'>;
  private readonly limiteMs: number;

  constructor(baseDeDatos: Pick<Consultor, 'query'>, limiteMs = LIMITE_POR_DEFECTO_MS) {
    this.baseDeDatos = baseDeDatos;
    this.limiteMs = limiteMs;
  }

  async ejecutar(): Promise<EstadoDeSalud> {
    let temporizador: ReturnType<typeof setTimeout> | undefined;
    const vencido = new Promise<never>((_resolver, rechazar) => {
      temporizador = setTimeout(() => rechazar(new Error('La base no contesto a tiempo.')), this.limiteMs);
    });
    try {
      await Promise.race([this.baseDeDatos.query('SELECT 1'), vencido]);
      return 'ok';
    } catch {
      return 'sin-base-de-datos';
    } finally {
      clearTimeout(temporizador);
    }
  }
}
