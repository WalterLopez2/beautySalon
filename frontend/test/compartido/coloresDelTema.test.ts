// Los colores de la pagina y del panel (src/index.css), en claro y oscuro.
// Se leen del archivo real: si alguien cambia un color, estas pruebas dicen
// si el texto se sigue leyendo bien (WCAG AA: contraste de 4,5 o mas).

/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// Se lee como texto: Vitest no carga los estilos al importarlos.
const CSS = readFileSync(new URL('../../src/index.css', import.meta.url), 'utf-8')

type Colores = Record<string, string>

// Las variables --color-* del primer bloque que empieza con `selector {`.
function coloresDe(selector: string): Colores {
  const inicio = CSS.indexOf(`${selector} {`)
  if (inicio < 0) throw new Error(`No esta el bloque ${selector} en index.css`)
  const bloque = CSS.slice(inicio, CSS.indexOf('}', inicio))
  return Object.fromEntries([...bloque.matchAll(/--color-([a-z-]+):\s*(#[0-9a-f]{6});/gi)].map(([, nombre, valor]) => [nombre, valor.toLowerCase()]))
}

function luminancia(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const canal = Number.parseInt(hex.slice(i, i + 2), 16) / 255
    return canal <= 0.03928 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contraste(a: string, b: string): number {
  const [clara, oscura] = [luminancia(a), luminancia(b)].sort((x, y) => y - x)
  return (clara + 0.05) / (oscura + 0.05)
}

const CLARO = coloresDe(':root')
const OSCURO = coloresDe(":root[data-tema='oscuro']")
const OSCURO_DEL_EQUIPO = coloresDe(":root:not([data-tema='claro'])")

describe('colores del tema', () => {
  it('el modo oscuro usa la paleta del rediseno (cafe espresso, marfil y dorado)', () => {
    expect(OSCURO).toMatchObject({
      background: '#1b1410',
      surface: '#251c16',
      sand: '#2f241b',
      ink: '#f4eadf',
      muted: '#bba996',
      gold: '#d8ae5e',
      'on-gold': '#1b1410',
      line: '#3a2e25',
    })
  })

  it('el oscuro del equipo (Automatico) y el elegido a mano son el mismo', () => {
    expect(OSCURO_DEL_EQUIPO).toEqual(OSCURO)
  })

  describe.each([
    ['claro', CLARO],
    ['oscuro', OSCURO],
  ])('en modo %s el texto se lee bien', (_modo, colores) => {
    it.each(['background', 'surface', 'sand'])('sobre %s', (fondo) => {
      for (const texto of ['ink', 'muted', 'gold']) {
        expect(contraste(colores[texto] ?? '', colores[fondo] ?? ''), `${texto} sobre ${fondo}`).toBeGreaterThanOrEqual(4.5)
      }
    })

    it('el texto de los botones dorados', () => {
      expect(contraste(colores['on-gold'] ?? '', colores.gold ?? '')).toBeGreaterThanOrEqual(4.5)
    })
  })
})
