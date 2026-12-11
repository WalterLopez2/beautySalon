// Formulario de inicio de sesion: una tarjeta centrada en la pantalla. Los
// estilos estan en VistaDuena.css. No tiene logica de sesion: todo llega por
// props desde useSesion. Lo unico propio es si la contrasena se ve o no, que
// es solo de la pantalla.

import { useState, type FormEvent } from 'react'
import { ListaDeErrores } from '../../compartido/componentes/ListaDeErrores.tsx'
import type { CredencialesDTO } from '../../compartido/tipos/api.ts'
import type { Credenciales } from '../features/sesion/Credenciales.ts'
import { SelectorDeTema } from '../../compartido/componentes/SelectorDeTema.tsx'

interface Props {
  credenciales: Credenciales
  enviando: boolean
  errores: string[]
  aviso: string | null
  onCambiar: (cambios: Partial<CredencialesDTO>) => void
  onEnviar: () => void
}

export function FormularioDeLogin({ credenciales, enviando, errores, aviso, onCambiar, onEnviar }: Props) {
  const [contrasenaVisible, setContrasenaVisible] = useState(false)

  function enviar(evento: FormEvent<HTMLFormElement>): void {
    evento.preventDefault()
    // Por seguridad, al enviar vuelve a ocultarse: no queda a la vista mientras entra.
    setContrasenaVisible(false)
    onEnviar()
  }

  return (
    <main className="login">
      <form className="login__tarjeta" onSubmit={enviar} aria-labelledby="titulo-login" noValidate>
        <h1 id="titulo-login" className="login__titulo">
          Panel del salon
        </h1>
        <p className="login__introduccion">Entra para ver tu agenda y administrar tu salon.</p>

        {aviso && (
          <p className="login__aviso" role="status">
            {aviso}
          </p>
        )}

        <label htmlFor="login-usuario" className="login__etiqueta">
          Usuario
        </label>
        <input
          className="login__campo"
          id="login-usuario"
          name="usuario"
          autoComplete="username"
          value={credenciales.usuario}
          onChange={(evento) => onCambiar({ usuario: evento.target.value })}
          disabled={enviando}
          required
        />

        <label htmlFor="login-contrasena" className="login__etiqueta">
          Contrasena
        </label>
        <div className="login__contrasena">
          <input
            className="login__campo"
            id="login-contrasena"
            name="contrasena"
            type={contrasenaVisible ? 'text' : 'password'}
            autoComplete="current-password"
            value={credenciales.contrasena}
            onChange={(evento) => onCambiar({ contrasena: evento.target.value })}
            disabled={enviando}
            required
          />
          {/* type="button": mostrarla no envia el formulario. */}
          <button
            type="button"
            className="login__ver-contrasena"
            aria-label={contrasenaVisible ? 'Ocultar contrasena' : 'Mostrar contrasena'}
            aria-pressed={contrasenaVisible}
            aria-controls="login-contrasena"
            onClick={() => setContrasenaVisible((visible) => !visible)}
            disabled={enviando}
          >
            {contrasenaVisible ? 'Ocultar' : 'Ver'}
          </button>
        </div>

        <ListaDeErrores errores={errores} />

        <button type="submit" className="login__entrar" disabled={enviando}>
          {enviando ? 'Entrando...' : 'Entrar'}
        </button>
      </form>
      <SelectorDeTema lugar="panel" />
    </main>
  )
}
