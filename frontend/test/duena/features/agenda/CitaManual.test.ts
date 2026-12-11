// Pruebas unitarias de la cita que la duena agenda a mano: el borrador del
// formulario, el caso de uso y el pedido que llega a la API.
//
// El frontend solo avisa antes de enviar. Las reglas que dependen del salon
// (horario, horas ocupadas, el pasado) las decide el backend.
//
// Dobles de prueba: el repositorio y el cliente HTTP son stubs con spies (vi.fn).

import { describe, expect, it, vi } from 'vitest'
import type { CitaManualAgendadaDTO, SolicitudDeCitaDTO } from '../../../../src/compartido/tipos/api.ts'
import { TELEFONO_INVALIDO } from '../../../../src/compartido/utils/telefono.ts'
import type { Http } from '../../../../src/compartido/http/clienteHttp.ts'
import { AgendarCitaManual, CitaManualInvalida } from '../../../../src/duena/features/agenda/AgendarCitaManual.ts'
import { BorradorDeCitaManual } from '../../../../src/duena/features/agenda/BorradorDeCitaManual.ts'
import { RepositorioAgendaHttp } from '../../../../src/duena/features/agenda/repositorioAgenda.ts'
import { Servicio } from '../../../../src/compartido/dominio/Servicio.ts'
import { citaDePrueba } from '../../../compartido/datosDePrueba.ts'

const JUEVES = '2026-11-26'

// Lo que la duena llenaria para Ana: corte a las 10:15 del jueves.
const borradorCompleto = BorradorDeCitaManual.vacio(JUEVES).con({
  servicioIds: [3],
  inicio: '10:15',
  nombre: '  Ana Lopez ',
  telefono: ' 9999-0000 ',
})

const solicitudEsperada: SolicitudDeCitaDTO = {
  servicioIds: [3],
  fecha: JUEVES,
  inicio: '10:15',
  contacto: { nombre: 'Ana Lopez', telefono: '9999-0000', correo: null },
}

const respuestaDeLaApi: CitaManualAgendadaDTO = {
  ...citaDePrueba({ id: 42, fecha: JUEVES, inicio: '10:15', estado: 'confirmada' }),
  codigoDeConsulta: 'ABCDE23456',
}

describe('BorradorDeCitaManual', () => {
  it('empieza en el dia que la duena esta mirando en la agenda', () => {
    expect(BorradorDeCitaManual.vacio(JUEVES).campos.fecha).toBe(JUEVES)
  })

  it('pide servicio, hora, nombre y telefono, con un mensaje por campo', () => {
    expect(BorradorDeCitaManual.vacio(JUEVES).errores()).toEqual([
      'Elegi al menos un servicio.',
      'Escribi la hora.',
      'Escribi el nombre de la clienta.',
      TELEFONO_INVALIDO,
    ])
  })

  it('sin fecha pide la fecha', () => {
    expect(borradorCompleto.con({ fecha: '' }).errores()).toEqual(['Elegi la fecha.'])
  })

  it('la hora puede ser cualquier minuto, no solo un turno', () => {
    expect(borradorCompleto.errores()).toEqual([])
    expect(borradorCompleto.estaCompleto()).toBe(true)
  })

  it.each(['25:00', '10:60', '10', 'diez'])('una hora como "%s" no es una hora', (inicio) => {
    expect(borradorCompleto.con({ inicio }).errores()).toEqual(['Escribi la hora.'])
  })

  it('un nombre de puros espacios no cuenta', () => {
    expect(borradorCompleto.con({ nombre: '   ' }).errores()).toEqual(['Escribi el nombre de la clienta.'])
  })

  it('envia los datos sin espacios de mas y sin correo', () => {
    expect(borradorCompleto.aDTO()).toEqual(solicitudEsperada)
  })
})

describe('BorradorDeCitaManual con varios servicios', () => {
  const corte = new Servicio(3, 'Corte', '', 250, 45, 'Cabello')
  const manicure = new Servicio(5, 'Manicure', '', 300, 60, 'Unas')
  const catalogo = [corte, manicure]

  it('marcar un servicio lo agrega al final: se hacen en ese orden', () => {
    const borrador = BorradorDeCitaManual.vacio(JUEVES).alternarServicio(5).alternarServicio(3)

    expect(borrador.campos.servicioIds).toEqual([5, 3])
    expect(borrador.estaElegido(3)).toBe(true)
  })

  it('volver a marcarlo lo quita', () => {
    const borrador = BorradorDeCitaManual.vacio(JUEVES).alternarServicio(5).alternarServicio(3).alternarServicio(5)

    expect(borrador.campos.servicioIds).toEqual([3])
    expect(borrador.estaElegido(5)).toBe(false)
  })

  it('suma la duracion y el precio de lo elegido, y junta los nombres en orden', () => {
    const borrador = borradorCompleto.con({ servicioIds: [5, 3] })

    expect(borrador.totalCon(catalogo)).toEqual({ nombres: 'Manicure + Corte', duracionMin: 105, precio: 550 })
  })

  it('sin servicios no hay total', () => {
    expect(BorradorDeCitaManual.vacio(JUEVES).totalCon(catalogo)).toBeNull()
  })

  it('envia la lista en orden', () => {
    expect(borradorCompleto.con({ servicioIds: [5, 3] }).aDTO().servicioIds).toEqual([5, 3])
  })
})

describe('AgendarCitaManual', () => {
  function crearCaso() {
    const repositorio = {
      agendar: vi.fn(async (_solicitud: SolicitudDeCitaDTO) => ({
        cita: { id: 42 } as never,
        codigoDeConsulta: 'ABCDE23456',
      })),
    }
    return { caso: new AgendarCitaManual(repositorio), repositorio }
  }

  it('con datos que faltan avisa y no llama a la API', async () => {
    const { caso, repositorio } = crearCaso()

    await expect(caso.ejecutar(BorradorDeCitaManual.vacio(JUEVES))).rejects.toBeInstanceOf(CitaManualInvalida)
    expect(repositorio.agendar).not.toHaveBeenCalled()
  })

  it('envia la solicitud y devuelve la cita con el codigo para la clienta', async () => {
    const { caso, repositorio } = crearCaso()

    const agendada = await caso.ejecutar(borradorCompleto)

    expect(repositorio.agendar).toHaveBeenCalledWith(solicitudEsperada)
    expect(agendada.codigoDeConsulta).toBe('ABCDE23456')
  })
})

describe('RepositorioAgendaHttp.agendar', () => {
  it('publica en /panel/citas y arma la cita del panel con su codigo', async () => {
    // Arrange
    const publicar = vi.fn(async () => respuestaDeLaApi)
    const repositorio = new RepositorioAgendaHttp({ publicar } as unknown as Http)

    // Act
    const { cita, codigoDeConsulta } = await repositorio.agendar(solicitudEsperada)

    // Assert
    expect(publicar).toHaveBeenCalledWith('/panel/citas', solicitudEsperada)
    expect(cita.id).toBe(42)
    expect(cita.estado).toBe('confirmada')
    expect(codigoDeConsulta).toBe('ABCDE23456')
  })
})
