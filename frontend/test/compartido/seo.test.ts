// @vitest-environment jsdom
//
// Lo que ve un buscador, WhatsApp o Facebook al leer la pagina: el HTML tal
// cual sale del servidor, SIN ejecutar JavaScript. Por eso estas etiquetas
// van fijas en index.html y no las pone React.

import { describe, expect, it } from 'vitest'
import HTML from '../../index.html?raw'

// Con glob, un robots.txt que falta cuenta como vacio y falla su prueba, no el archivo entero.
const ROBOTS: string =
  Object.values(import.meta.glob<string>('../../public/robots.txt', { query: '?raw', import: 'default', eager: true }))[0] ?? ''

const documento = new DOMParser().parseFromString(HTML, 'text/html')
const meta = (atributo: string, valor: string) =>
  documento.querySelector(`meta[${atributo}="${valor}"]`)?.getAttribute('content') ?? ''

describe('index.html para buscadores y redes', () => {
  it('describe el salon en una frase de 40 caracteres o mas', () => {
    expect(meta('name', 'description').length).toBeGreaterThanOrEqual(40)
  })

  it('al compartir el enlace se ve titulo, descripcion e imagen (Open Graph)', () => {
    expect(meta('property', 'og:title')).not.toBe('')
    expect(meta('property', 'og:description').length).toBeGreaterThanOrEqual(40)
    expect(meta('property', 'og:type')).toBe('website')
    // Las redes solo aceptan la imagen con su direccion completa, con HTTPS.
    expect(meta('property', 'og:image')).toMatch(/^https:\/\/.+\.png$/)
    expect(meta('property', 'og:url')).toMatch(/^https:\/\//)
  })

  it('la imagen para compartir tiene el tamano que piden las redes', () => {
    expect(meta('property', 'og:image:width')).toBe('1200')
    expect(meta('property', 'og:image:height')).toBe('630')
    expect(meta('property', 'og:image:alt')).not.toBe('')
    expect(meta('name', 'twitter:card')).toBe('summary_large_image')
  })

  it('dice cual es su direccion oficial', () => {
    const canonica = documento.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? ''

    expect(canonica).toMatch(/^https:\/\//)
    expect(canonica).toBe(meta('property', 'og:url'))
  })

  it('publica el codigo de verificacion del proyecto', () => {
    expect(meta('name', 'codigo-de-verificacion')).toBe('LEARN-CAP-64CE7E9E')
  })
})

describe('robots.txt', () => {
  it('deja indexar la pagina publica', () => {
    expect(ROBOTS).toMatch(/^User-agent: \*$/m)
    expect(ROBOTS).toMatch(/^Allow: \/$/m)
  })

  it('pide no indexar el panel de la duena ni la API', () => {
    expect(ROBOTS).toMatch(/^Disallow: \/panel$/m)
    expect(ROBOTS).toMatch(/^Disallow: \/api\/$/m)
  })
})
