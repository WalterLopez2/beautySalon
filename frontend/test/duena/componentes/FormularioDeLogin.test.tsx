// @vitest-environment jsdom
//
// Prueba de componente del login: el boton para ver u ocultar la contrasena.
// Sirve para revisar lo que se escribio en el celular; por seguridad, la
// contrasena vuelve a ocultarse sola al enviar, asi no queda a la vista.
//
// Doble de prueba: `onEnviar` es un spy (vi.fn).

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FormularioDeLogin } from '../../../src/duena/componentes/FormularioDeLogin.tsx'
import { Credenciales } from '../../../src/duena/features/sesion/Credenciales.ts'

function dibujarLogin({ enviando = false } = {}) {
  const onEnviar = vi.fn()
  render(
    <FormularioDeLogin
      credenciales={new Credenciales('delmy', 'secreta123')}
      enviando={enviando}
      errores={[]}
      aviso={null}
      onCambiar={() => {}}
      onEnviar={onEnviar}
    />,
  )
  return { onEnviar }
}

const campoDeContrasena = () => screen.getByLabelText('Contrasena') as HTMLInputElement
const botonVer = () => screen.getByRole('button', { name: /contrasena/i })

afterEach(cleanup)

describe('FormularioDeLogin: ver la contrasena', () => {
  it('empieza oculta, con un boton para mostrarla', () => {
    dibujarLogin()

    expect(campoDeContrasena().type).toBe('password')
    expect(botonVer().textContent).toBe('Ver')
    expect(botonVer().getAttribute('aria-label')).toBe('Mostrar contrasena')
    expect(botonVer().getAttribute('aria-pressed')).toBe('false')
    expect(botonVer().getAttribute('aria-controls')).toBe('login-contrasena')
  })

  it('al tocarlo se ve lo escrito, y el boton dice que ahora la oculta', () => {
    dibujarLogin()

    fireEvent.click(botonVer())

    expect(campoDeContrasena().type).toBe('text')
    expect(botonVer().textContent).toBe('Ocultar')
    expect(botonVer().getAttribute('aria-label')).toBe('Ocultar contrasena')
    expect(botonVer().getAttribute('aria-pressed')).toBe('true')
  })

  it('al tocarlo otra vez se vuelve a ocultar', () => {
    dibujarLogin()

    fireEvent.click(botonVer())
    fireEvent.click(botonVer())

    expect(campoDeContrasena().type).toBe('password')
  })

  it('mostrarla no envia el formulario', () => {
    const { onEnviar } = dibujarLogin()

    fireEvent.click(botonVer())

    expect(onEnviar).not.toHaveBeenCalled()
  })

  it('al enviar se oculta sola: no queda a la vista mientras entra', () => {
    // Arrange: la duena la mostro para revisarla.
    const { onEnviar } = dibujarLogin()
    fireEvent.click(botonVer())

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))

    // Assert
    expect(onEnviar).toHaveBeenCalledOnce()
    expect(campoDeContrasena().type).toBe('password')
  })

  it('mientras entra, el boton no se puede tocar', () => {
    dibujarLogin({ enviando: true })

    expect((botonVer() as HTMLButtonElement).disabled).toBe(true)
  })
})
