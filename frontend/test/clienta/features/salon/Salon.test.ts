// Pruebas unitarias del salon como lo ve la clienta: aqui, la esencia que
// escribe la duena. Logica pura: no necesita dobles.

import { describe, expect, it } from 'vitest'
import { Salon } from '../../../../src/clienta/features/salon/Salon.ts'
import type { InformacionDelSalonDTO } from '../../../../src/compartido/tipos/api.ts'

function salonCon(esencia: string | null): Salon {
  const informacion: InformacionDelSalonDTO = {
    nombre: 'Salon de Prueba',
    marca: null,
    eslogan: null,
    descripcion: null,
    telefono: null,
    esencia,
    direccion: null,
    instagram: null,
    facebook: null,
    tiktok: null,
  }
  return Salon.desdeDTO({ informacion, reservas: null, diasDeAtencion: [] })
}

describe('Salon: nuestra esencia', () => {
  it('cada salto de linea que escribio la duena es un parrafo', () => {
    // Arrange
    const salon = salonCon('Empezamos en la sala de la casa.\nHoy atendemos a todo Chamelecon.')

    // Act y Assert
    expect(salon.parrafosDeLaEsencia()).toEqual([
      'Empezamos en la sala de la casa.',
      'Hoy atendemos a todo Chamelecon.',
    ])
  })

  it('las lineas vacias y los espacios de mas no se muestran', () => {
    // Arrange: como queda al dejar una linea en blanco entre parrafos.
    const salon = salonCon('  Primer parrafo.  \n\n   \nSegundo parrafo.\n')

    // Act y Assert
    expect(salon.parrafosDeLaEsencia()).toEqual(['Primer parrafo.', 'Segundo parrafo.'])
  })

  it('sin esencia no hay parrafos y la seccion no se muestra', () => {
    expect(salonCon(null).parrafosDeLaEsencia()).toEqual([])
    expect(salonCon('   ').parrafosDeLaEsencia()).toEqual([])
  })

  it('un salon que todavia no tiene informacion tampoco tiene esencia', () => {
    const sinInformacion = Salon.desdeDTO({ informacion: null, reservas: null, diasDeAtencion: [] })
    expect(sinInformacion.parrafosDeLaEsencia()).toEqual([])
  })
})
