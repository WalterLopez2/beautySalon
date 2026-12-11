// Prueba E2E: una clienta reserva una cita de principio a fin, como lo haria
// desde su celular o su compu.
//
// Doble de prueba: la API es un fake que vive en la prueba (page.route). Da
// el salon, los servicios y las horas, y guarda la solicitud que llega para
// comprobar que el frontend envio exactamente lo que la clienta eligio.

import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import type {
  AgendaDelDiaDTO,
  CitaAgendadaDTO,
  SalonDTO,
  ServicioDTO,
  SolicitudDeCitaDTO,
} from '../src/compartido/tipos/api.ts'

// Hoy, para el salon, es jueves 26 de noviembre de 2026. La pagina usa la
// fecha que da el servidor, asi que la prueba no depende del dia en que corra.
const SALON: SalonDTO = {
  informacion: {
    nombre: 'Salon de Prueba',
    marca: 'PRUEBA',
    eslogan: 'Tu belleza, nuestro arte',
    descripcion: null,
    telefono: '99887766',
    esencia: null,
    direccion: null,
    instagram: null,
    facebook: null,
    tiktok: null,
  },
  reservas: { hoy: '2026-11-26', ahora: '08:00', ultimaFecha: '2026-12-31', horasParaConfirmar: 24, diasLibres: [], zonaHoraria: 'America/Tegucigalpa', maxServiciosPorCita: 3 },
  diasDeAtencion: [1, 2, 3, 4, 5, 6].map((diaSemana) => ({ diaSemana, apertura: '09:00', cierre: '18:00' })),
  preguntas: [],
  versionDelLogo: null,
}

const SERVICIOS: ServicioDTO[] = [
  { id: 1, nombre: 'Corte', descripcion: 'Con lavado', precio: 250, duracionMin: 60, categoria: 'Cabello' },
  { id: 2, nombre: 'Manicure', descripcion: null, precio: 300, duracionMin: 45, categoria: 'Unas' },
]

function agendaDel(fecha: string): AgendaDelDiaDTO {
  return {
    fecha,
    abierto: true,
    apertura: '09:00',
    cierre: '18:00',
    intervaloMin: 60,
    noAntesDe: null,
    ocupadas: [{ inicio: '10:00', duracionMin: 60 }], // las 10:00 ya estan tomadas
  }
}

// Instala la API falsa y devuelve las solicitudes de cita que recibio.
async function simularApi(page: Page): Promise<SolicitudDeCitaDTO[]> {
  const solicitudes: SolicitudDeCitaDTO[] = []

  await page.route('**/api/**', async (route) => {
    const pedido = route.request()
    const url = new URL(pedido.url())

    if (url.pathname.endsWith('/salon')) return route.fulfill({ json: SALON })
    if (url.pathname.endsWith('/servicios')) return route.fulfill({ json: SERVICIOS })
    if (url.pathname.endsWith('/citas/agenda')) {
      return route.fulfill({ json: agendaDel(url.searchParams.get('fecha') ?? '') })
    }
    if (url.pathname.endsWith('/citas') && pedido.method() === 'POST') {
      const solicitud = pedido.postDataJSON() as SolicitudDeCitaDTO
      solicitudes.push(solicitud)
      const agendada: CitaAgendadaDTO = {
        id: 77,
        servicioId: solicitud.servicioIds[0],
        servicioNombre: 'Manicure',
        servicios: [{ id: solicitud.servicioIds[0], nombre: 'Manicure', duracionMin: 45, precio: 300 }],
        fecha: solicitud.fecha,
        inicio: solicitud.inicio,
        duracionMin: 45,
        estado: 'pendiente',
        precio: 300,
        codigoDeConsulta: 'K7P2-M9QX',
      }
      return route.fulfill({ status: 201, json: agendada })
    }
    return route.fulfill({ status: 404, json: { error: 'Ruta no simulada en la prueba' } })
  })

  return solicitudes
}

test('una clienta reserva una cita y recibe su codigo de consulta', async ({ page }) => {
  // Arrange
  const solicitudes = await simularApi(page)
  await page.goto('/')
  const reservar = page.locator('#reservar')

  // Act: los cuatro pasos, uno a la vez. Sin servicio no se puede seguir.
  // El servicio (una casilla) y la hora (un radio) son etiquetas con estilo
  // sobre el control oculto: se toca el texto visible, como lo haria la clienta.
  await expect(reservar.getByRole('button', { name: 'Continuar: elige el dia' })).toBeDisabled()
  await reservar.locator('label.opcion-servicio', { hasText: 'Manicure' }).click()
  await expect(reservar.getByRole('checkbox', { name: /Manicure/ })).toBeChecked()
  await reservar.getByRole('button', { name: 'Continuar: elige el dia' }).click()

  await reservar.getByRole('button', { name: /^viernes, 27 de noviembre$/ }).click()
  await reservar.getByRole('button', { name: 'Continuar: elige la hora' }).click()

  await expect(reservar.getByRole('radio', { name: /10:00/ })).toHaveCount(0) // ocupada
  await reservar.locator('label.opcion-hora', { hasText: '11:00' }).click()
  await expect(reservar.getByRole('radio', { name: /11:00/ })).toBeChecked()
  await reservar.getByRole('button', { name: 'Continuar: tus datos' }).click()

  await reservar.getByLabel('Nombre').fill('Maria Lopez')
  await reservar.getByLabel('Telefono').fill('9988-7766')
  await reservar.getByRole('button', { name: 'Confirmar mi cita' }).click()

  // Assert: la clienta ve su comprobante con el codigo...
  await expect(page.getByRole('heading', { name: 'Tu cita quedo agendada' })).toBeVisible()
  await expect(page.getByText('K7P2-M9QX')).toBeVisible()

  // ...puede guardarla en Google Calendar a la hora real del salon (11:00 en
  // Tegucigalpa = 17:00 UTC), sin que el enlace lleve su codigo...
  const enGoogle = new URL(
    (await page.getByRole('link', { name: 'Agregar a Google Calendar' }).getAttribute('href')) ?? '',
  )
  expect(enGoogle.searchParams.get('dates')).toBe('20261127T170000Z/20261127T174500Z')
  expect(enGoogle.toString()).not.toContain('K7P2-M9QX')

  // ...o en cualquier otro calendario, con el archivo .ics.
  const [descarga] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Otro calendario (.ics)' }).click(),
  ])
  expect(descarga.suggestedFilename()).toBe('cita-77.ics')
  const ics = await readFile((await descarga.path()) ?? '', 'utf-8')
  expect(ics).toContain('DTSTART:20261127T170000Z')
  expect(ics).not.toContain('K7P2-M9QX')

  // ...y al servidor llego exactamente lo que eligio.
  expect(solicitudes).toEqual([
    {
      servicioIds: [2],
      fecha: '2026-11-27',
      inicio: '11:00',
      contacto: { nombre: 'Maria Lopez', telefono: '9988-7766', correo: null },
    },
  ])
})

test('un domingo no se puede elegir porque el salon esta cerrado', async ({ page }) => {
  // Arrange
  await simularApi(page)
  await page.goto('/')

  const reservar = page.locator('#reservar')
  await reservar.locator('label.opcion-servicio', { hasText: 'Manicure' }).click()
  await reservar.getByRole('button', { name: 'Continuar: elige el dia' }).click()

  // Act
  const domingo = reservar.getByRole('button', { name: /^domingo, 29 de noviembre/ })

  // Assert
  await expect(domingo).toBeDisabled()
})
