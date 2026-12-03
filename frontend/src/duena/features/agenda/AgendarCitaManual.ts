// Caso de uso: la duena agenda a mano la cita de una clienta que llamo por
// telefono. Valida el borrador antes de llamar a la API para dar un mensaje
// inmediato; las reglas del salon las decide el backend.

import { ErrorDeValidacion } from '../../../compartido/dominio/ErrorDeValidacion.ts'
import type { BorradorDeCitaManual } from './BorradorDeCitaManual.ts'
import type { CitaManualAgendada, RepositorioAgenda } from './repositorioAgenda.ts'

export class CitaManualInvalida extends ErrorDeValidacion {
  constructor(errores: string[]) {
    super(errores)
    this.name = 'CitaManualInvalida'
  }
}

export class AgendarCitaManual {
  private readonly repositorio: Pick<RepositorioAgenda, 'agendar'>

  constructor(repositorio: Pick<RepositorioAgenda, 'agendar'>) {
    this.repositorio = repositorio
  }

  async ejecutar(borrador: BorradorDeCitaManual): Promise<CitaManualAgendada> {
    const errores = borrador.errores()
    if (errores.length > 0) {
      throw new CitaManualInvalida(errores)
    }
    return this.repositorio.agendar(borrador.aDTO())
  }
}
