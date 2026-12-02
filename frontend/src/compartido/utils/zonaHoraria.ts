// Pasar entre la hora "de reloj de pared" de una zona horaria (las 10:00 en
// Tegucigalpa) y el instante exacto en UTC, en los dos sentidos. Sirve para
// que un calendario externo muestre la cita a la hora real del salon, y para
// saber que hora marca el reloj del salon, este donde este la clienta.

const MINUTO_MS = 60_000

// Lo que marca el reloj de una zona: fecha YYYY-MM-DD y hora HH:MM.
export interface RelojDeLaZona {
  fecha: string
  hora: string
}

// El instante UTC en que el reloj de `zona` marca `fecha` y `hora`.
export function instanteEnZona(fecha: string, hora: string, zona: string): Date {
  const [anio, mes, dia] = fecha.split('-').map(Number)
  const [horas, minutos] = hora.split(':').map(Number)
  const comoSiFueraUtc = Date.UTC(anio, mes - 1, dia, horas, minutos)

  // Se corrige dos veces: si la zona cambia de horario (verano) justo entre
  // la primera estimacion y el resultado, la segunda vuelta lo ajusta.
  const primera = comoSiFueraUtc - desfaseEn(zona, new Date(comoSiFueraUtc))
  return new Date(comoSiFueraUtc - desfaseEn(zona, new Date(primera)))
}

// Lo contrario: que fecha y hora marca el reloj de `zona` en ese instante.
export function relojEnZona(instante: Date, zona: string): RelojDeLaZona {
  const valor = partesEnZona(zona, instante)
  return { fecha: `${valor('year')}-${valor('month')}-${valor('day')}`, hora: `${valor('hour')}:${valor('minute')}` }
}

// Cuantos milisegundos va adelantada `zona` respecto de UTC en ese instante
// (Tegucigalpa: -6 horas).
function desfaseEn(zona: string, instante: Date): number {
  const parte = partesEnZona(zona, instante)
  const valor = (tipo: Intl.DateTimeFormatPartTypes) => Number(parte(tipo))
  const relojDeLaZona = Date.UTC(valor('year'), valor('month') - 1, valor('day'), valor('hour'), valor('minute'))
  const instanteSinSegundos = Math.floor(instante.getTime() / MINUTO_MS) * MINUTO_MS
  return relojDeLaZona - instanteSinSegundos
}

// Cada parte del reloj de la zona como texto de dos cifras ("03"), salvo el
// anio. Con `h23` la medianoche es "00" y no "24".
function partesEnZona(zona: string, instante: Date): (tipo: Intl.DateTimeFormatPartTypes) => string {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: zona,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(instante)
  return (tipo) => partes.find((parte) => parte.type === tipo)?.value ?? ''
}
