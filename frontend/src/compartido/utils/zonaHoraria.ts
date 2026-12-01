// Pasar una fecha y hora "de reloj de pared" de una zona horaria (las 10:00 en
// Tegucigalpa) al instante exacto en UTC. Sirve para que un calendario externo
// muestre la cita a la hora real del salon, este donde este la clienta.

const MINUTO_MS = 60_000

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

// Cuantos milisegundos va adelantada `zona` respecto de UTC en ese instante
// (Tegucigalpa: -6 horas).
function desfaseEn(zona: string, instante: Date): number {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: zona,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(instante)
  const valor = (tipo: Intl.DateTimeFormatPartTypes) => Number(partes.find((parte) => parte.type === tipo)?.value)
  const relojDeLaZona = Date.UTC(valor('year'), valor('month') - 1, valor('day'), valor('hour'), valor('minute'))
  const instanteSinSegundos = Math.floor(instante.getTime() / MINUTO_MS) * MINUTO_MS
  return relojDeLaZona - instanteSinSegundos
}
