// Pruebas unitarias del salon como lo ve la clienta: la esencia, la direccion,
// las redes que escribe la duena y si esta abierto ahora. Logica pura: no
// necesita dobles.

import { describe, expect, it } from 'vitest'
import { Salon } from '../../../../src/clienta/features/salon/Salon.ts'
import type { InformacionDelSalonDTO, PlazoDeReservaDTO, PreguntaFrecuenteDTO } from '../../../../src/compartido/tipos/api.ts'

function salonCon(cambios: Partial<InformacionDelSalonDTO>): Salon {
  const informacion: InformacionDelSalonDTO = {
    nombre: 'Salon de Prueba',
    marca: null,
    eslogan: null,
    descripcion: null,
    telefono: null,
    esencia: null,
    direccion: null,
    instagram: null,
    facebook: null,
    tiktok: null,
    ...cambios,
  }
  return Salon.desdeDTO({ informacion, reservas: null, diasDeAtencion: [], preguntas: [], versionDelLogo: null })
}

const sinInformacion = Salon.desdeDTO({ informacion: null, reservas: null, diasDeAtencion: [], preguntas: [], versionDelLogo: null })

describe('Salon: nuestra esencia', () => {
  it('cada salto de linea que escribio la duena es un parrafo', () => {
    // Arrange
    const salon = salonCon({ esencia: 'Empezamos en la sala de la casa.\nHoy atendemos a todo Chamelecon.' })

    // Act y Assert
    expect(salon.parrafosDeLaEsencia()).toEqual([
      'Empezamos en la sala de la casa.',
      'Hoy atendemos a todo Chamelecon.',
    ])
  })

  it('las lineas vacias y los espacios de mas no se muestran', () => {
    // Arrange: como queda al dejar una linea en blanco entre parrafos.
    const salon = salonCon({ esencia: '  Primer parrafo.  \n\n   \nSegundo parrafo.\n' })

    // Act y Assert
    expect(salon.parrafosDeLaEsencia()).toEqual(['Primer parrafo.', 'Segundo parrafo.'])
  })

  it('sin esencia no hay parrafos y la seccion no se muestra', () => {
    expect(salonCon({ esencia: null }).parrafosDeLaEsencia()).toEqual([])
    expect(salonCon({ esencia: '   ' }).parrafosDeLaEsencia()).toEqual([])
  })

  it('un salon que todavia no tiene informacion tampoco tiene esencia', () => {
    expect(sinInformacion.parrafosDeLaEsencia()).toEqual([])
  })
})

describe('Salon: redes sociales', () => {
  it('arma cada enlace con el dominio fijo de su red', () => {
    // Arrange
    const salon = salonCon({ instagram: 'salon.delmy', facebook: 'SalonDelmy', tiktok: 'salon_delmy' })

    // Act y Assert
    expect(salon.redes.map((red) => red.enlace)).toEqual([
      'https://www.instagram.com/salon.delmy',
      'https://www.facebook.com/SalonDelmy',
      'https://www.tiktok.com/@salon_delmy',
    ])
  })

  it('solo muestra las redes que la duena lleno', () => {
    expect(salonCon({ tiktok: 'salon_delmy' }).redes.map((red) => red.nombre)).toEqual(['TikTok'])
    expect(sinInformacion.redes).toEqual([])
  })

  it('un usuario que no cumple la regla no se convierte en enlace', () => {
    // Arrange: por si llegara algo raro, aunque el backend ya no lo deja guardar.
    const salon = salonCon({ instagram: 'javascript:alert(1)', facebook: 'evil.com/x' })

    // Act y Assert
    expect(salon.redes).toEqual([])
  })
})

describe('Salon: direccion', () => {
  it('busca la direccion en el mapa junto al nombre del salon', () => {
    const salon = salonCon({ direccion: 'Col. Los Alamos & 3a calle' })

    expect(salon.enlaceDelMapa()).toBe(
      'https://www.google.com/maps/search/?api=1&query=' +
        encodeURIComponent('Salon de Prueba, Col. Los Alamos & 3a calle'),
    )
  })

  it('sin direccion no hay enlace al mapa', () => {
    expect(salonCon({ direccion: '   ' }).enlaceDelMapa()).toBeNull()
    expect(sinInformacion.enlaceDelMapa()).toBeNull()
  })
})

describe('Salon: preguntas frecuentes', () => {
  function salonConPreguntas(preguntas: PreguntaFrecuenteDTO[]): Salon {
    return Salon.desdeDTO({ informacion: null, reservas: null, diasDeAtencion: [], preguntas, versionDelLogo: null })
  }

  it('las muestra en el orden que eligio la duena, sin espacios de mas', () => {
    const salon = salonConPreguntas([
      { id: 9, pregunta: ' Atienden sin cita? ', respuesta: ' Si, si hay espacio. ' },
      { id: 4, pregunta: 'Aceptan tarjeta?', respuesta: 'Si, todas.' },
    ])

    expect(salon.preguntas).toEqual([
      { id: 9, pregunta: 'Atienden sin cita?', respuesta: 'Si, si hay espacio.' },
      { id: 4, pregunta: 'Aceptan tarjeta?', respuesta: 'Si, todas.' },
    ])
  })

  it('una pregunta sin texto no se muestra', () => {
    const salon = salonConPreguntas([
      { id: 1, pregunta: '   ', respuesta: 'Si' },
      { id: 2, pregunta: 'Aceptan tarjeta?', respuesta: '  ' },
    ])

    expect(salon.preguntas).toEqual([])
  })
})

describe('Salon: logo', () => {
  function salonConLogo(versionDelLogo: string | null): Salon {
    return Salon.desdeDTO({ informacion: null, reservas: null, diasDeAtencion: [], preguntas: [], versionDelLogo })
  }

  // La version va en la direccion: si la duena sube otro logo, la direccion
  // cambia y el navegador no muestra el viejo que tenia guardado.
  it('arma la direccion de la imagen con la version del logo', () => {
    expect(salonConLogo('2026-11-29T21:00:00.000Z').logo).toBe(
      '/api/salon/logo?v=2026-11-29T21%3A00%3A00.000Z',
    )
  })

  it('sin logo no hay imagen y el encabezado muestra la marca', () => {
    expect(salonConLogo(null).logo).toBeNull()
  })
})

describe('Salon: abierto o cerrado ahora', () => {
  // La pagina se cargo el martes 1 de diciembre de 2026 a las 17:58 en
  // Tegucigalpa. El martes y el miercoles abre de 9:00 a 18:00.
  const MINUTO = 60_000
  const reservas: PlazoDeReservaDTO = {
    hoy: '2026-12-01',
    ahora: '17:58',
    ultimaFecha: '2026-12-31',
    horasParaConfirmar: 2,
    diasLibres: [],
    zonaHoraria: 'America/Tegucigalpa',
    maxServiciosPorCita: 3,
  }
  const salon = Salon.desdeDTO({
    informacion: null,
    reservas,
    diasDeAtencion: [
      { diaSemana: 2, apertura: '09:00', cierre: '18:00' },
      { diaSemana: 3, apertura: '09:00', cierre: '18:00' },
    ],
    preguntas: [],
    versionDelLogo: null,
  })

  it('recien cargada la pagina, usa la hora que mando el salon', () => {
    expect(salon.ahoraEnElSalon()).toEqual({ fecha: '2026-12-01', hora: '17:58' })
    expect(salon.estadoAhora()).toEqual({ abierto: true, cierre: '18:00' })
  })

  it('con la pagina abierta, cierra cuando llega la hora de cerrar', () => {
    expect(salon.estadoAhora(1 * MINUTO)).toEqual({ abierto: true, cierre: '18:00' })
    expect(salon.estadoAhora(2 * MINUTO)).toEqual({
      abierto: false,
      proximaApertura: { fecha: '2026-12-02', hora: '09:00' },
    })
  })

  it('pasada la medianoche, hoy es el dia siguiente', () => {
    // De las 17:58 a las 00:00 pasan 6 horas y 2 minutos.
    expect(salon.ahoraEnElSalon(362 * MINUTO)).toEqual({ fecha: '2026-12-02', hora: '00:00' })
  })

  it('abre cuando llega la hora de abrir', () => {
    // De las 17:58 del martes a las 9:00 del miercoles pasan 15 horas y 2 minutos.
    expect(salon.estadoAhora(901 * MINUTO)).toEqual({
      abierto: false,
      proximaApertura: { fecha: '2026-12-02', hora: '09:00' },
    })
    expect(salon.estadoAhora(902 * MINUTO)).toEqual({ abierto: true, cierre: '18:00' })
  })

  it('si no recibe reservas no se sabe la hora del salon', () => {
    expect(sinInformacion.ahoraEnElSalon()).toBeNull()
    expect(sinInformacion.estadoAhora()).toBeNull()
  })
})
