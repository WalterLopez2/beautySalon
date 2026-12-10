// Formato del correo de la clienta (opcional al pedir cita), igual que en el
// backend. Sin expresion regular con retroceso: un texto largo no traba la
// pagina (ReDoS). SonarCloud lo marco como typescript:S8786.

import { describe, expect, it } from 'vitest'
import { esCorreoValido } from '../../../src/compartido/utils/correo.ts'

describe('esCorreoValido', () => {
  it.each(['ana@correo.com', 'a.b+c@sub.dominio.hn', 'a@b.c', 'a@b..c'])('acepta %j', (correo) => {
    expect(esCorreoValido(correo)).toBe(true)
  })

  it.each(['', 'ana', 'ana@', '@correo.com', 'ana@correo', 'ana@.com', 'ana@correo.', 'ana@@correo.com', 'ana@co@rreo.com', 'ana@correo.com@otro', 'ana @correo.com', 'ana@cor reo.com', 'ana@correo.com\n'])(
    'rechaza %j',
    (correo) => {
      expect(esCorreoValido(correo)).toBe(false)
    },
  )

  it('responde al instante aunque le manden puntos y mas puntos', () => {
    const inicio = performance.now()

    expect(esCorreoValido(`a@${'.'.repeat(50_000)} `)).toBe(false)

    expect(performance.now() - inicio).toBeLessThan(100)
  })
})
