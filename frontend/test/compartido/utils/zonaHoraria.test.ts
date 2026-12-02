// Pruebas unitarias de relojEnZona: que fecha y hora marca el reloj del salon
// en un instante dado. Logica pura: el instante se pasa, no se lee del equipo.

import { describe, expect, it } from 'vitest'
import { instanteEnZona, relojEnZona } from '../../../src/compartido/utils/zonaHoraria.ts'

const TEGUCIGALPA = 'America/Tegucigalpa'
const NUEVA_YORK = 'America/New_York'

const en = (iso: string) => new Date(iso)

describe('relojEnZona', () => {
  it('las 23:58 en UTC son las 17:58 en Tegucigalpa (UTC-6)', () => {
    expect(relojEnZona(en('2026-12-01T23:58:00Z'), TEGUCIGALPA)).toEqual({ fecha: '2026-12-01', hora: '17:58' })
  })

  it('a la medianoche del salon cambia la fecha y la hora es 00:00, no 24:00', () => {
    expect(relojEnZona(en('2026-12-02T05:59:00Z'), TEGUCIGALPA)).toEqual({ fecha: '2026-12-01', hora: '23:59' })
    expect(relojEnZona(en('2026-12-02T06:00:00Z'), TEGUCIGALPA)).toEqual({ fecha: '2026-12-02', hora: '00:00' })
  })

  it('ignora los segundos: el reloj del salon marca minutos', () => {
    expect(relojEnZona(en('2026-12-01T23:58:59.999Z'), TEGUCIGALPA)).toEqual({ fecha: '2026-12-01', hora: '17:58' })
  })

  it('respeta el cambio al horario de verano', () => {
    // El 8 de marzo de 2026 Nueva York pasa de las 1:59 directo a las 3:00.
    expect(relojEnZona(en('2026-03-08T06:30:00Z'), NUEVA_YORK)).toEqual({ fecha: '2026-03-08', hora: '01:30' })
    expect(relojEnZona(en('2026-03-08T07:30:00Z'), NUEVA_YORK)).toEqual({ fecha: '2026-03-08', hora: '03:30' })
  })

  it('es lo contrario de instanteEnZona', () => {
    const instante = instanteEnZona('2026-07-15', '10:45', NUEVA_YORK)

    expect(relojEnZona(instante, NUEVA_YORK)).toEqual({ fecha: '2026-07-15', hora: '10:45' })
  })
})
