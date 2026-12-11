// Pruebas unitarias de la solicitud de cita de la clienta con uno o varios
// servicios seguidos: se suman la duracion y el precio, y las horas se buscan
// para el total. Logica pura: no necesita dobles.

import { describe, expect, it } from 'vitest'
import { DatosDeContacto } from '../../../../src/clienta/features/agendamiento/DatosDeContacto.ts'
import { SolicitudDeCita } from '../../../../src/clienta/features/agendamiento/SolicitudDeCita.ts'
import { Servicio } from '../../../../src/compartido/dominio/Servicio.ts'

const CORTE = new Servicio(1, 'Corte', '', 250.1, 45, 'Cabello')
const MANICURA = new Servicio(3, 'Manicura', '', 200.2, 60, 'Unas')
const PEDICURE = new Servicio(4, 'Pedicure', '', 300, 30, 'Pedicure')
const MAXIMO = 2

const conCorteYManicura = SolicitudDeCita.vacia().alternarServicio(CORTE, MAXIMO).alternarServicio(MANICURA, MAXIMO)

describe('SolicitudDeCita con varios servicios', () => {
  it('empieza sin servicios', () => {
    expect(SolicitudDeCita.vacia().servicios).toEqual([])
  })

  it('marcar agrega al final, en el orden en que se haran', () => {
    expect(conCorteYManicura.servicios).toEqual([CORTE, MANICURA])
    expect(conCorteYManicura.estaElegido(MANICURA)).toBe(true)
    expect(conCorteYManicura.estaElegido(PEDICURE)).toBe(false)
  })

  it('volver a marcar un servicio lo quita', () => {
    expect(conCorteYManicura.alternarServicio(CORTE, MAXIMO).servicios).toEqual([MANICURA])
  })

  it('no deja pasar del maximo de la duena', () => {
    expect(conCorteYManicura.puedeAgregarMas(MAXIMO)).toBe(false)
    expect(conCorteYManicura.alternarServicio(PEDICURE, MAXIMO).servicios).toEqual([CORTE, MANICURA])
    expect(SolicitudDeCita.vacia().alternarServicio(CORTE, MAXIMO).puedeAgregarMas(MAXIMO)).toBe(true)
  })

  it('suma la duracion y el precio (sin errores de centavos) y junta los nombres', () => {
    expect(conCorteYManicura.duracionMin()).toBe(105)
    expect(conCorteYManicura.precio()).toBe(450.3)
    expect(conCorteYManicura.nombres()).toBe('Corte + Manicura')
  })

  it('sin servicios la duracion y el precio son cero', () => {
    expect(SolicitudDeCita.vacia().duracionMin()).toBe(0)
    expect(SolicitudDeCita.vacia().precio()).toBe(0)
  })

  it('sin servicios no hay franja aunque haya hora', () => {
    expect(SolicitudDeCita.vacia().conHora('10:00').franja()).toBeNull()
  })

  it('la franja dura lo que suman los servicios', () => {
    const franja = conCorteYManicura.conHora('10:00').franja()

    expect(franja?.fin()).toBe('11:45')
  })

  it('cambiar los servicios borra la hora: con otra duracion puede no caber', () => {
    const conHora = conCorteYManicura.conFecha('2026-12-15').conHora('10:00')

    const sinCorte = conHora.alternarServicio(CORTE, MAXIMO)

    expect(sinCorte.hora).toBe('')
    expect(sinCorte.fecha).toBe('2026-12-15')
  })

  describe('el servicio pedido desde una tarjeta', () => {
    it('se suma a lo elegido', () => {
      const pedido = SolicitudDeCita.vacia().alternarServicio(MANICURA, MAXIMO).conServicioPedido(CORTE, MAXIMO)

      expect(pedido.servicios).toEqual([MANICURA, CORTE])
    })

    it('si ya estaba elegido no se repite ni se quita, aunque haya lugar', () => {
      expect(conCorteYManicura.conServicioPedido(CORTE, MAXIMO + 1).servicios).toEqual([CORTE, MANICURA])
    })

    it('si ya se llego al maximo queda lo que habia', () => {
      expect(conCorteYManicura.conServicioPedido(PEDICURE, MAXIMO).servicios).toEqual([CORTE, MANICURA])
    })
  })

  it('sin servicios pide elegir al menos uno', () => {
    expect(SolicitudDeCita.vacia().errores()).toContain('Elige al menos un servicio.')
  })

  it('manda la lista de servicios en orden', () => {
    const contacto = DatosDeContacto.vacios().con({ nombre: 'Ana Lopez', telefono: '9988-7766' })
    const completa = conCorteYManicura.conFecha('2026-12-15').conHora('10:00').conContacto(contacto)

    expect(completa.aDTO().servicioIds).toEqual([1, 3])
  })
})
