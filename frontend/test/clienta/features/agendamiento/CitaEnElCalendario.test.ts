// Pruebas unitarias de la cita como evento de calendario (Google y .ics) y de
// la conversion de la hora del salon a UTC. Logica pura: no necesita navegador.

import { describe, expect, it } from 'vitest'
import { CitaEnElCalendario } from '../../../../src/clienta/features/agendamiento/CitaEnElCalendario.ts'
import { Salon } from '../../../../src/clienta/features/salon/Salon.ts'
import { Cita } from '../../../../src/compartido/dominio/Cita.ts'
import type { EstadoCita, InformacionDelSalonDTO, PlazoDeReservaDTO } from '../../../../src/compartido/tipos/api.ts'
import { instanteEnZona } from '../../../../src/compartido/utils/zonaHoraria.ts'
import { citaDePrueba } from '../../../compartido/datosDePrueba.ts'

const TEGUCIGALPA = 'America/Tegucigalpa'

function salonCon(cambios: Partial<InformacionDelSalonDTO> = {}, zonaHoraria: string | null = TEGUCIGALPA): Salon {
  const informacion: InformacionDelSalonDTO = {
    nombre: 'Salon Delmy',
    marca: null,
    eslogan: null,
    descripcion: null,
    telefono: null,
    esencia: null,
    direccion: 'Colonia Los Alamos, frente a la pulperia',
    instagram: null,
    facebook: null,
    tiktok: null,
    ...cambios,
  }
  // Sin zona = el salon todavia no recibe reservas (no hay plazo).
  const reservas: PlazoDeReservaDTO | null = zonaHoraria
    ? { hoy: '2026-12-01', ahora: '08:00', ultimaFecha: '2026-12-31', horasParaConfirmar: 24, diasLibres: [], zonaHoraria, maxServiciosPorCita: 3 }
    : null
  return Salon.desdeDTO({ informacion, reservas, diasDeAtencion: [], preguntas: [], versionDelLogo: null })
}

// Corte de 60 minutos el 10 de diciembre a las 10:00 del salon.
function citaDe(estado: EstadoCita = 'confirmada'): Cita {
  return Cita.desdeDTO(citaDePrueba({ id: 42, fecha: '2026-12-10', inicio: '10:00', estado }))
}

describe('instanteEnZona', () => {
  it('las 10:00 en Tegucigalpa (UTC-6) son las 16:00 en UTC', () => {
    expect(instanteEnZona('2026-12-10', '10:00', TEGUCIGALPA).toISOString()).toBe('2026-12-10T16:00:00.000Z')
  })

  it('respeta el horario de verano de las zonas que lo tienen', () => {
    // Nueva York: UTC-5 en invierno, UTC-4 en verano.
    expect(instanteEnZona('2026-01-15', '10:00', 'America/New_York').toISOString()).toBe('2026-01-15T15:00:00.000Z')
    expect(instanteEnZona('2026-07-15', '10:00', 'America/New_York').toISOString()).toBe('2026-07-15T14:00:00.000Z')
  })

  it('acierta tambien el mismo dia en que la zona cambia al horario de verano', () => {
    // El 8 de marzo de 2026 Nueva York adelanta el reloj a las 2:00 (UTC-5 -> UTC-4).
    // La primera estimacion cae del otro lado del cambio; la segunda lo corrige.
    expect(instanteEnZona('2026-03-08', '03:30', 'America/New_York').toISOString()).toBe('2026-03-08T07:30:00.000Z')
  })
})

describe('CitaEnElCalendario.para', () => {
  it.each<EstadoCita>(['pendiente', 'confirmada'])('se ofrece para una cita %s', (estado) => {
    expect(CitaEnElCalendario.para(citaDe(estado), salonCon())).not.toBeNull()
  })

  it.each<EstadoCita>(['cancelada', 'vencida', 'atendida'])('no se ofrece para una cita %s', (estado) => {
    expect(CitaEnElCalendario.para(citaDe(estado), salonCon())).toBeNull()
  })

  it('sin la zona del salon no se ofrece: la hora podria salir corrida', () => {
    expect(CitaEnElCalendario.para(citaDe(), salonCon({}, null))).toBeNull()
    expect(CitaEnElCalendario.para(citaDe(), null)).toBeNull()
  })
})

describe('enlaceDeGoogle', () => {
  const enlace = new URL(CitaEnElCalendario.para(citaDe(), salonCon())!.enlaceDeGoogle())
  const parametro = (nombre: string) => enlace.searchParams.get(nombre)

  it('abre la pantalla de "crear evento" de Google Calendar', () => {
    expect(enlace.origin + enlace.pathname).toBe('https://calendar.google.com/calendar/render')
    expect(parametro('action')).toBe('TEMPLATE')
  })

  it('lleva el servicio, el salon, la direccion y la hora exacta en UTC', () => {
    expect(parametro('text')).toBe('Corte en Salon Delmy')
    expect(parametro('location')).toBe('Colonia Los Alamos, frente a la pulperia')
    expect(parametro('dates')).toBe('20261210T160000Z/20261210T170000Z')
  })

  it('nunca incluye el codigo de consulta', () => {
    expect(enlace.toString().toLowerCase()).not.toContain('codigo')
  })
})

describe('contenidoIcs', () => {
  const ahora = new Date('2026-12-01T12:00:00Z')

  function ics(cambios: Partial<InformacionDelSalonDTO> = {}): string {
    return CitaEnElCalendario.para(citaDe(), salonCon(cambios))!.contenidoIcs(ahora)
  }

  it('es un evento con su hora exacta, un recordatorio y lineas CRLF', () => {
    const contenido = ics()

    expect(contenido).toContain('BEGIN:VEVENT\r\n')
    expect(contenido).toContain('UID:cita-42@beautysalon\r\n')
    expect(contenido).toContain('DTSTART:20261210T160000Z\r\n')
    expect(contenido).toContain('DTEND:20261210T170000Z\r\n')
    expect(contenido).toContain('TRIGGER:-PT2H\r\n')
    expect(contenido.endsWith('END:VCALENDAR\r\n')).toBe(true)
  })

  it('lo que escribio la duena no puede agregar campos al archivo', () => {
    // Un salto de linea en la direccion, si no se escapara, crearia un campo nuevo.
    const contenido = ics({ direccion: 'Col. Centro; 3a calle, casa 5\nATTENDEE:mailto:otra@ejemplo.com' })

    expect(contenido).toContain('LOCATION:Col. Centro\\; 3a calle\\, casa 5\\nATTENDEE:mailto:otra@ejemplo.com')
    expect(contenido).not.toMatch(/\r\nATTENDEE:/)
  })

  it('dobla las lineas largas a 75 bytes, tambien con letras con tilde', () => {
    const contenido = ics({ direccion: 'Colonia Peña Blanca, ' + 'calle de la Señora Ángela '.repeat(6) })
    const codificador = new TextEncoder()

    for (const linea of contenido.split('\r\n')) {
      expect(codificador.encode(linea).length).toBeLessThanOrEqual(75)
    }
    // Al desdoblar (quitar "CRLF + espacio") vuelve el texto completo.
    expect(contenido.replace(/\r\n /g, '')).toContain('LOCATION:Colonia Peña Blanca\\, calle de la Señora Ángela')
  })
})
