// El maximo de servicios por cita es una regla de reserva mas: la duena la
// ve en el formulario, la cambia y se guarda junto con las demas.

import { describe, expect, it } from 'vitest'
import { HorarioSemanal, REGLAS_DE_RESERVA } from '../../../../src/duena/features/horario/HorarioSemanal.ts'
import type { HorarioSemanalDTO } from '../../../../src/compartido/tipos/api.ts'

const guardado: HorarioSemanalDTO = {
  configurado: true,
  zonaHoraria: 'America/Tegucigalpa',
  intervaloMin: 30,
  maxCitasPendientes: 2,
  maxServiciosPorCita: 4,
  diasDeAnticipacion: 60,
  horasParaConfirmar: 24,
  citasPorConexionAlDia: 5,
  dias: [{ diaSemana: 1, apertura: '09:00', cierre: '18:00' }],
}

describe('HorarioSemanal: maximo de servicios por cita', () => {
  it('esta en el formulario con los bordes que acepta el backend (1 a 10)', () => {
    expect(REGLAS_DE_RESERVA.find((regla) => regla.campo === 'maxServiciosPorCita')).toMatchObject({ minimo: 1, maximo: 10 })
  })

  it('muestra lo guardado y lo vuelve a mandar al guardar', () => {
    const horario = HorarioSemanal.desdeDTO(guardado)

    expect(horario.valorDe('maxServiciosPorCita')).toBe(4)
    expect(horario.aDTO().maxServiciosPorCita).toBe(4)
  })
})
