// El salon como lo ve la clienta: quien es y si esta recibiendo reservas.
// Todo lo escribe la duena en el panel.

import type { InformacionDelSalonDTO, PreguntaFrecuenteDTO, SalonDTO } from '../../../compartido/tipos/api.ts'
import {
  NOMBRE_DE_LA_RED,
  REDES_SOCIALES,
  enlaceDeRed,
  esUsuarioValido,
  type RedSocial,
} from '../../../compartido/utils/redesSociales.ts'
import { PlazoDeReserva } from '../agendamiento/PlazoDeReserva.ts'
import { direccionDelLogo } from '../../../compartido/utils/logo.ts'
import { instanteEnZona, relojEnZona, type RelojDeLaZona } from '../../../compartido/utils/zonaHoraria.ts'
import { HorarioDeAtencion, type EstadoDelSalon } from './HorarioDeAtencion.ts'

export interface RedDelSalon {
  red: RedSocial
  nombre: string // "Instagram"
  usuario: string
  enlace: string
}

export interface PreguntaDelSalon {
  id: number
  pregunta: string
  respuesta: string
}

const BUSCAR_EN_EL_MAPA = 'https://www.google.com/maps/search/?api=1&query='

export class Salon {
  readonly nombre: string
  readonly marca: string
  readonly eslogan: string
  readonly descripcion: string
  readonly telefono: string | null
  readonly esencia: string // "Nuestra esencia"; vacia = la seccion no se muestra
  readonly direccion: string
  readonly redes: readonly RedDelSalon[] // solo las que la duena lleno
  readonly preguntas: readonly PreguntaDelSalon[] // vacia = la seccion no se muestra
  readonly logo: string | null // direccion de la imagen; null = se muestra la marca en texto
  // null = no recibe reservas en linea.
  readonly plazo: PlazoDeReserva | null
  readonly horario: HorarioDeAtencion
  // Hora del salon al cargar la pagina (HH:MM); null si no recibe reservas.
  private readonly ahora: string | null
  // La del salon: para agendar la cita en el calendario de la clienta y
  // para saber que hora marca el reloj del salon mientras la pagina esta abierta.
  readonly zonaHoraria: string | null

  constructor(
    informacion: InformacionDelSalonDTO | null,
    plazo: PlazoDeReserva | null,
    horario: HorarioDeAtencion,
    ahora: string | null,
    preguntas: readonly PreguntaFrecuenteDTO[],
    versionDelLogo: string | null,
    zonaHoraria: string | null,
  ) {
    this.nombre = informacion?.nombre ?? ''
    this.marca = informacion?.marca ?? this.nombre
    this.eslogan = informacion?.eslogan ?? ''
    this.descripcion = informacion?.descripcion ?? ''
    this.telefono = informacion?.telefono ?? null
    this.esencia = informacion?.esencia?.trim() ?? ''
    this.direccion = informacion?.direccion?.trim() ?? ''
    this.redes = redesDe(informacion)
    this.preguntas = preguntasConTexto(preguntas)
    this.logo = versionDelLogo && direccionDelLogo(versionDelLogo)
    this.plazo = plazo
    this.horario = horario
    this.ahora = ahora
    this.zonaHoraria = zonaHoraria
  }

  static desdeDTO({ informacion, reservas, diasDeAtencion, preguntas, versionDelLogo }: SalonDTO): Salon {
    return new Salon(
      informacion,
      reservas && PlazoDeReserva.desdeDTO(reservas),
      HorarioDeAtencion.desdeDTO(diasDeAtencion),
      reservas?.ahora ?? null,
      preguntas,
      versionDelLogo,
      reservas?.zonaHoraria ?? null,
    )
  }

  // La fecha y la hora del salon, `transcurridoMs` despues de cargar la
  // pagina. Se parte de la hora que mando el servidor y no del reloj del
  // equipo, que puede estar mal o en otra zona. null si no recibe reservas.
  ahoraEnElSalon(transcurridoMs = 0): RelojDeLaZona | null {
    if (!this.plazo || !this.ahora || !this.zonaHoraria) return null
    const alCargar = instanteEnZona(this.plazo.primeraFecha, this.ahora, this.zonaHoraria)
    return relojEnZona(new Date(alCargar.getTime() + transcurridoMs), this.zonaHoraria)
  }

  // Si esta abierto en este momento; null si no hay hora con que saberlo.
  estadoAhora(transcurridoMs = 0): EstadoDelSalon | null {
    const ahora = this.ahoraEnElSalon(transcurridoMs)
    return ahora && this.horario.estadoEn(ahora.fecha, ahora.hora)
  }

  recibeReservas(): boolean {
    return this.plazo !== null
  }

  // La duena separa sus parrafos con saltos de linea; los vacios no cuentan.
  parrafosDeLaEsencia(): string[] {
    return this.esencia
      .split('\n')
      .map((parrafo) => parrafo.trim())
      .filter(Boolean)
  }

  // Busca la direccion en Google Maps, junto al nombre para que la encuentre mejor.
  enlaceDelMapa(): string | null {
    if (!this.direccion) return null
    const busqueda = [this.nombre, this.direccion].filter(Boolean).join(', ')
    return BUSCAR_EN_EL_MAPA + encodeURIComponent(busqueda)
  }

  tituloDeLaPagina(): string {
    return [this.nombre, this.eslogan].filter(Boolean).join(' · ')
  }
}

// Las redes que la duena lleno, en el orden de siempre. Un usuario que no
// cumple la regla no se muestra (el backend ya no lo deja guardar).
function redesDe(informacion: InformacionDelSalonDTO | null): RedDelSalon[] {
  return REDES_SOCIALES.flatMap((red) => {
    const usuario = informacion?.[red]
    if (!usuario || !esUsuarioValido(red, usuario)) return []
    return [{ red, nombre: NOMBRE_DE_LA_RED[red], usuario, enlace: enlaceDeRed(red, usuario) }]
  })
}

// Sin espacios de mas; una pregunta o respuesta vacia no se muestra.
function preguntasConTexto(preguntas: readonly PreguntaFrecuenteDTO[]): PreguntaDelSalon[] {
  return preguntas.flatMap(({ id, pregunta, respuesta }) => {
    const conTexto = { id, pregunta: pregunta.trim(), respuesta: respuesta.trim() }
    return conTexto.pregunta && conTexto.respuesta ? [conTexto] : []
  })
}
