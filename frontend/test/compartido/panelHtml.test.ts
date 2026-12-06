// @vitest-environment jsdom
//
// panel.html: lo que llega al abrir /panel ANTES de que cargue JavaScript. Ya
// trae el formulario de login escrito, asi sin JavaScript se ve un login real
// y nunca datos. Al cargar, React lo reemplaza por el formulario de verdad.

import { describe, expect, it } from 'vitest'

// Con glob, un panel.html que falta cuenta como vacio y falla cada prueba.
const HTML: string =
  Object.values(import.meta.glob<string>('../../panel.html', { query: '?raw', import: 'default', eager: true }))[0] ?? ''
const documento = new DOMParser().parseFromString(HTML, 'text/html')

describe('panel.html', () => {
  it('llega con el formulario de login: usuario, contrasena y boton', () => {
    const formulario = documento.querySelector('#root form')

    expect(formulario?.querySelector('input[name="usuario"][autocomplete="username"]')).not.toBeNull()
    expect(formulario?.querySelector('input[name="contrasena"][type="password"]')).not.toBeNull()
    expect(formulario?.querySelector('button[type="submit"]')?.textContent).toBe('Entrar')
  })

  it('si se envia antes de que cargue JavaScript, la contrasena nunca va en la URL', () => {
    expect(documento.querySelector('#root form')?.getAttribute('method')).toBe('post')
  })

  it('cada campo tiene su etiqueta, como el formulario de React', () => {
    for (const id of ['login-usuario', 'login-contrasena']) {
      expect(documento.querySelector(`label[for="${id}"]`)).not.toBeNull()
      expect(documento.getElementById(id)).not.toBeNull()
    }
  })

  it('carga la misma aplicacion, que toma el control al cargar', () => {
    expect(documento.querySelector('script[type="module"][src="/src/main.tsx"]')).not.toBeNull()
  })

  it('los buscadores no lo indexan: no hay nada que buscar en el panel', () => {
    expect(documento.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex, nofollow')
  })

  it('es una pagina completa: idioma, viewport y titulo', () => {
    expect(documento.documentElement.lang).toBe('es')
    expect(documento.querySelector('meta[name="viewport"]')).not.toBeNull()
    expect(documento.title).toBe('Panel del salon')
  })
})
