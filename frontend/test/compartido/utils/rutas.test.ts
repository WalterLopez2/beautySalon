// Pruebas unitarias de que vista corresponde a cada direccion. La pagina solo
// tiene dos: la publica (/) y el panel de la duena (/panel y lo que cuelga de
// el). Cualquier otra direccion es "no encontrada", igual que en el servidor,
// que responde 404. Logica pura.

import { describe, expect, it } from 'vitest'
import { vistaDeLaRuta } from '../../../src/compartido/utils/rutas.ts'

describe('vistaDeLaRuta', () => {
  it('la raiz es la pagina publica de la clienta', () => {
    expect(vistaDeLaRuta('/')).toBe('clienta')
  })

  it.each(['/panel', '/panel/', '/panel/agenda', '/panel.html'])('%s es el panel de la duena', (ruta) => {
    expect(vistaDeLaRuta(ruta)).toBe('duena')
  })

  it.each(['/no-existe', '/panelx', '/admin', '/panel-viejo/agenda', '/index.htm'])(
    '%s no existe: se muestra "pagina no encontrada", no la pagina publica',
    (ruta) => {
      expect(vistaDeLaRuta(ruta)).toBe('no-encontrada')
    },
  )

  it('index.html es la raiz (algunos navegadores y servidores la piden asi)', () => {
    expect(vistaDeLaRuta('/index.html')).toBe('clienta')
  })
})
