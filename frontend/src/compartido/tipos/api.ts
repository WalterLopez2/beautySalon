// Contratos de datos que viajan por HTTP (DTO = Data Transfer Object).
// Son la frontera con el backend: aqui no hay logica, solo la forma del JSON.
// Las clases del dominio se construyen a partir de estos tipos y nunca al reves.

export type EstadoCita = 'pendiente' | 'confirmada' | 'atendida' | 'cancelada' | 'vencida'

export interface ServicioDTO {
  id: number
  nombre: string
  descripcion: string | null
  precio: number
  duracionMin: number
  categoria: string | null
}

export interface FranjaOcupadaDTO {
  inicio: string // HH:MM
  duracionMin: number
}

// El horario viene del servidor (lo configura la duena). Si `abierto` es
// false, el salon no atiende ese dia y apertura/cierre llegan en null.
export interface AgendaDelDiaDTO {
  fecha: string // YYYY-MM-DD
  abierto: boolean
  apertura: string | null // HH:MM
  cierre: string | null // HH:MM
  intervaloMin: number | null
  noAntesDe: string | null // HH:MM; solo hoy, con el reloj del salon
  ocupadas: FranjaOcupadaDTO[]
}

// Lo que la duena escribe en "Mi salon" y muestra la pagina publica.
export interface InformacionDelSalonDTO {
  nombre: string
  marca: string | null // nombre corto del encabezado
  eslogan: string | null
  descripcion: string | null
  telefono: string | null // WhatsApp
  esencia: string | null // "Nuestra esencia"; null = la seccion no se muestra
  direccion: string | null
  // Solo el usuario de cada red (sin @ ni enlace); null = no se muestra.
  instagram: string | null
  facebook: string | null
  tiktok: string | null
}

export interface PlazoDeReservaDTO {
  hoy: string // YYYY-MM-DD en la zona del salon
  ahora: string // HH:MM en la zona del salon
  ultimaFecha: string
  horasParaConfirmar: number
  diasLibres: string[] // YYYY-MM-DD que la duena cerro completos (sin motivo)
  zonaHoraria: string // IANA, por ejemplo America/Tegucigalpa
  maxServiciosPorCita: number // cuantos servicios se pueden juntar en una cita
}

// Lo que la duena escribe de una pregunta frecuente.
export interface DatosDePreguntaDTO {
  pregunta: string
  respuesta: string
}

export interface PreguntaFrecuenteDTO extends DatosDePreguntaDTO {
  id: number
}

export interface SalonDTO {
  informacion: InformacionDelSalonDTO | null // null = la duena todavia no la llena
  reservas: PlazoDeReservaDTO | null // null = no recibe reservas
  diasDeAtencion: DiaDeAtencionDTO[] // solo los que abre; vacio = sin horario
  preguntas: PreguntaFrecuenteDTO[] // en el orden de la duena; vacio = la seccion no se muestra
  versionDelLogo: string | null // cuando cambio el logo; null = no hay logo
}

// Respuesta de GET, PUT y DELETE /panel/salon/logo.
export interface EstadoDelLogoDTO {
  actualizadoEn: string | null // null = no hay logo
}

// Un servicio de la cita, con el precio y la duracion del dia que se agendo.
export interface ServicioDeLaCitaDTO {
  id: number
  nombre: string
  duracionMin: number
  precio: number
}

export interface CitaDTO {
  id: number
  servicioId: number // el primero de la lista
  servicioNombre: string // los nombres juntos: "Pedicure + Manicura"
  servicios: ServicioDeLaCitaDTO[] // en el orden en que se hacen
  fecha: string // YYYY-MM-DD
  inicio: string // HH:MM
  duracionMin: number
  estado: EstadoCita
  precio: number
}

// Respuesta al agendar: el codigo de consulta llega UNA sola vez. La clienta
// lo necesita (junto con su telefono) para ver esa cita despues.
export interface CitaAgendadaDTO extends CitaDTO {
  codigoDeConsulta: string
}

export interface ConsultaDeHistorialDTO {
  telefono: string
  codigo: string
}

export interface ContactoDTO {
  nombre: string
  telefono: string
  correo: string | null
}

export interface SolicitudDeCitaDTO {
  servicioIds: number[] // en orden: se hacen seguidos
  fecha: string
  inicio: string
  contacto: ContactoDTO
}

// ----- Panel de la duena (rutas protegidas con la cookie de sesion) -----

export interface CredencialesDTO {
  usuario: string
  contrasena: string
}

// Respuesta del login y de GET /panel/sesion. El token no viene: viaja en una
// cookie que JavaScript no puede leer.
export interface SesionDTO {
  nombre: string
  expiraEn: string // fecha y hora ISO 8601
}

export interface ClientaDTO {
  id: number
  nombre: string
  telefono: string
  correo: string | null
}

// En el panel cada cita trae el nombre que escribieron al agendarla: el
// telefono no se verifica, asi que puede no ser el de la ficha.
export interface CitaDelHistorialDTO extends CitaDTO {
  nombreEscrito: string
}

// La duena ve la misma cita que la clienta, mas los datos de quien la pidio.
export interface CitaDelPanelDTO extends CitaDelHistorialDTO {
  clienta: ClientaDTO
}

// Respuesta de POST /panel/citas: la cita que agendo la duena y, por unica
// vez, el codigo de consulta para pasarselo a la clienta.
export interface CitaManualAgendadaDTO extends CitaDelPanelDTO {
  codigoDeConsulta: string
}

export interface CambioDeEstadoDTO {
  estado: EstadoCita
}

export interface HistorialDeClientaDTO {
  clienta: ClientaDTO
  citas: CitaDelHistorialDTO[]
}

// Lo que la duena llena en el formulario de un servicio.
export interface DatosServicioDTO {
  nombre: string
  descripcion: string | null
  precio: number
  duracionMin: number
  categoria: string | null
}

// En el panel se ven tambien los servicios pausados.
export interface ServicioDelPanelDTO extends DatosServicioDTO {
  id: number
  activo: boolean
}

export interface DiaDeAtencionDTO {
  diaSemana: number // 1 = lunes ... 7 = domingo
  apertura: string // HH:MM
  cierre: string // HH:MM
}

export interface HorarioSemanalDTO {
  configurado: boolean // false hasta que la duena guarda su horario por primera vez
  zonaHoraria: string | null
  intervaloMin: number | null
  maxCitasPendientes: number | null // citas por venir que puede tener una misma clienta
  maxServiciosPorCita: number | null // cuantos servicios se pueden juntar en una cita
  diasDeAnticipacion: number | null
  horasParaConfirmar: number | null
  citasPorConexionAlDia: number | null
  dias: DiaDeAtencionDTO[] // un dia que no esta en la lista = cerrado
}

export interface GuardarHorarioDTO {
  zonaHoraria: string
  intervaloMin: number
  maxCitasPendientes: number
  maxServiciosPorCita: number
  diasDeAnticipacion: number
  horasParaConfirmar: number
  citasPorConexionAlDia: number
  dias: DiaDeAtencionDTO[]
}

// Dia libre (sin horas) o tramo bloqueado (con horas) en un rango de fechas.
export interface BloqueoDTO {
  id: number
  desde: string // YYYY-MM-DD
  hasta: string // YYYY-MM-DD, inclusive
  inicio: string | null // HH:MM; null junto con `fin` = dia completo
  fin: string | null
  motivo: string | null
}

export type CrearBloqueoDTO = Omit<BloqueoDTO, 'id'>

// Las citas que ya estaban en ese tramo no se cancelan solas: la duena decide.
export interface BloqueoCreadoDTO {
  bloqueo: BloqueoDTO
  citasAfectadas: CitaDelPanelDTO[]
}
