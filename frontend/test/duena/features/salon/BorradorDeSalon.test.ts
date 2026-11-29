// Pruebas unitarias de "Mi salon": que se valida, que se envia y como se
// veria en la pagina publica. Logica pura: no necesita dobles.

import { describe, expect, it } from 'vitest'
import { BorradorDeSalon } from '../../../../src/duena/features/salon/BorradorDeSalon.ts'

const completo = BorradorDeSalon.desdeDTO({
  nombre: '  Salon Delmy ',
  marca: ' DELMY ',
  eslogan: ' Tu belleza, nuestro arte ',
  descripcion: '  Unas, pestanas y maquillaje.  ',
  telefono: ' 9988-7766 ',
  esencia: '  Empezamos en la sala de la casa.  ',
})

describe('BorradorDeSalon', () => {
  describe('errores', () => {
    it('un salon con nombre y telefono valido no tiene errores', () => {
      expect(completo.errores()).toEqual([])
    })

    it('el nombre es obligatorio', () => {
      expect(completo.con({ nombre: '   ' }).errores()).toEqual(['Escribi el nombre del salon.'])
    })

    it('el telefono es opcional, pero si se escribe debe ser de Honduras', () => {
      expect(completo.con({ telefono: '' }).errores()).toEqual([])
      expect(completo.con({ telefono: '123' }).errores()).toHaveLength(1)
    })
  })

  describe('aDTO', () => {
    it('envia el texto sin espacios y los opcionales vacios como null', () => {
      // Arrange
      const minimo = BorradorDeSalon.desdeDTO(null).con({ nombre: ' Salon Delmy ' })

      // Act y Assert
      expect(minimo.aDTO()).toEqual({
        nombre: 'Salon Delmy',
        marca: null,
        eslogan: null,
        descripcion: null,
        telefono: null,
        esencia: null,
      })
    })

    it('envia la esencia sin espacios de mas', () => {
      expect(completo.aDTO().esencia).toBe('Empezamos en la sala de la casa.')
    })
  })

  describe('vistaPrevia', () => {
    it('muestra lo escrito, sin espacios de mas', () => {
      expect(completo.vistaPrevia()).toEqual({
        marca: 'DELMY',
        titulo: 'Tu belleza, nuestro arte',
        descripcion: 'Unas, pestanas y maquillaje.',
        telefono: '9988-7766',
      })
    })

    it('sin nombre corto ni eslogan, usa el nombre del salon, igual que la pagina', () => {
      // Arrange
      const sinOpcionales = completo.con({ marca: '', eslogan: '' })

      // Act
      const vista = sinOpcionales.vistaPrevia()

      // Assert
      expect(vista.marca).toBe('Salon Delmy')
      expect(vista.titulo).toBe('Salon Delmy')
    })

    it('un salon recien creado muestra el titulo generico de la pagina', () => {
      expect(BorradorDeSalon.desdeDTO(null).vistaPrevia().titulo).toBe('Reservas en linea')
    })
  })
})
