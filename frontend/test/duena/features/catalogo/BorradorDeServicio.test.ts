// Pruebas unitarias del formulario de un servicio: que errores ve la duena y
// que se envia al backend. Logica pura: no necesita dobles.

import { describe, expect, it } from 'vitest'
import { Servicio } from '../../../../src/compartido/dominio/Servicio.ts'
import { BorradorDeServicio } from '../../../../src/duena/features/catalogo/BorradorDeServicio.ts'

const ERROR_DE_NOMBRE = 'Escribi el nombre del servicio.'
const ERROR_DE_PRECIO = 'El precio debe ser un numero igual o mayor a cero.'
const ERROR_DE_DURACION = 'La duracion debe ser un numero entero de minutos mayor a cero.'

const completo = BorradorDeServicio.vacio().con({
  nombre: '  Manicure  ',
  descripcion: '   ',
  precio: '300',
  duracionMin: '45',
  categoria: ' Unas ',
})

describe('BorradorDeServicio', () => {
  it('un formulario vacio pide nombre, precio y duracion', () => {
    expect(BorradorDeServicio.vacio().errores()).toEqual([ERROR_DE_NOMBRE, ERROR_DE_PRECIO, ERROR_DE_DURACION])
  })

  it('un formulario completo no tiene errores', () => {
    expect(completo.errores()).toEqual([])
    expect(completo.estaCompleto()).toBe(true)
  })

  it.each(['', '-1', 'abc'])('rechaza el precio "%s"', (precio) => {
    expect(completo.con({ precio }).errores()).toEqual([ERROR_DE_PRECIO])
  })

  it('acepta un servicio gratis (precio 0)', () => {
    expect(completo.con({ precio: '0' }).errores()).toEqual([])
  })

  it.each(['0', '30.5', '-15'])('rechaza la duracion "%s"', (duracionMin) => {
    expect(completo.con({ duracionMin }).errores()).toEqual([ERROR_DE_DURACION])
  })

  it('cambiar un campo devuelve un borrador nuevo sin tocar el anterior', () => {
    // Act
    const cambiado = completo.con({ nombre: 'Pedicure' })

    // Assert
    expect(cambiado.campos.nombre).toBe('Pedicure')
    expect(completo.campos.nombre).toBe('  Manicure  ')
  })

  describe('aDTO', () => {
    it('envia el texto sin espacios, los numeros como numeros y lo vacio como null', () => {
      expect(completo.aDTO()).toEqual({
        nombre: 'Manicure',
        descripcion: null,
        precio: 300,
        duracionMin: 45,
        categoria: 'Unas',
      })
    })

    it('no deja enviar un servicio con errores', () => {
      expect(() => BorradorDeServicio.vacio().aDTO()).toThrow('El servicio todavia tiene datos pendientes.')
    })
  })

  it('al editar, el formulario empieza con los datos del servicio', () => {
    // Arrange
    const servicio = new Servicio(7, 'Corte', 'Con lavado', 250, 60, 'Cabello')

    // Act
    const borrador = BorradorDeServicio.desdeServicio(servicio)

    // Assert
    expect(borrador.campos).toEqual({
      nombre: 'Corte',
      descripcion: 'Con lavado',
      precio: '250',
      duracionMin: '60',
      categoria: 'Cabello',
    })
  })
})
