// Pruebas unitarias del catalogo publico de servicios. Logica pura.

import { describe, expect, it } from 'vitest'
import { CatalogoServicios } from '../../../src/compartido/dominio/CatalogoServicios.ts'

function catalogoCon(...categorias: string[]): CatalogoServicios {
  return CatalogoServicios.desdeDTOs(
    categorias.map((categoria, i) => ({ id: i + 1, nombre: `Servicio ${i + 1}`, descripcion: null, precio: 100, duracionMin: 30, categoria })),
  )
}

describe('CatalogoServicios', () => {
  // Con sort() sin comparador, las mayusculas iban antes que las minusculas y
  // las letras con tilde al final (SonarCloud typescript:S2871).
  it('ordena las categorias como un diccionario, sin importar mayusculas ni tildes', () => {
    const catalogo = catalogoCon('Uñas', 'maquillaje', 'Cabello', 'Ácido hialurónico', 'Cabello')

    expect(catalogo.categorias()).toEqual(['Ácido hialurónico', 'Cabello', 'maquillaje', 'Uñas'])
  })

  it('los grupos siguen el mismo orden que las categorias', () => {
    const catalogo = catalogoCon('Uñas', 'maquillaje')

    expect(catalogo.agrupadosPorCategoria().map((grupo) => grupo.categoria)).toEqual(['maquillaje', 'Uñas'])
  })
})
