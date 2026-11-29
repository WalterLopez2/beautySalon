// El logo del salon en "Mi salon": muestra el actual y deja subir otro o
// quitarlo. Se guarda al elegir la imagen, sin esperar al boton de abajo.

import type { ChangeEvent } from 'react'
import { ListaDeErrores } from '../../../compartido/componentes/ListaDeErrores.tsx'
import { direccionDelLogo } from '../../../compartido/utils/logo.ts'
import { TIPOS_DE_IMAGEN } from '../../features/salon/logo/ArchivoDelLogo.ts'
import type { LogoEnPantalla } from '../../hooks/useLogoDelSalon.ts'
import { EstadoDeConsulta } from '../EstadoDeConsulta.tsx'

interface Props {
  logo: LogoEnPantalla
}

export function CampoDelLogo({ logo: l }: Props) {
  function elegir(evento: ChangeEvent<HTMLInputElement>): void {
    const archivo = evento.target.files?.[0]
    evento.target.value = '' // para poder elegir otra vez el mismo archivo
    if (archivo) void l.subir(archivo)
  }

  return (
    <fieldset className="grupo-panel">
      <legend className="grupo-panel__titulo">Logo</legend>
      <EstadoDeConsulta cargando={l.cargando} error={l.error} onReintentar={l.recargar}>
        <div className="logo-panel">
          <div className="logo-panel__marco">
            {l.version ? (
              <img className="logo-panel__imagen" src={direccionDelLogo(l.version)} alt="Logo actual del salon" />
            ) : (
              <span className="logo-panel__vacio">Sin logo</span>
            )}
          </div>

          <div className="logo-panel__acciones">
            <p className="campo-panel__ayuda" id="logo-ayuda">
              Opcional. PNG, JPG o WebP; mejor con fondo transparente. Sale arriba en tu pagina, en lugar del
              nombre corto.
            </p>
            <div className="acciones-panel">
              {/* El input real queda oculto: la etiqueta es el boton que se ve y se toca. */}
              <label className={`boton-archivo${l.guardando ? ' boton-archivo--deshabilitado' : ''}`}>
                {l.guardando ? 'Guardando...' : l.version ? 'Cambiar logo' : 'Subir logo'}
                <input
                  type="file"
                  className="boton-archivo__input"
                  accept={TIPOS_DE_IMAGEN.join(',')}
                  aria-describedby="logo-ayuda"
                  disabled={l.guardando}
                  onChange={elegir}
                />
              </label>
              {l.version && (
                <button type="button" onClick={() => void l.quitar()} disabled={l.guardando}>
                  Quitar logo
                </button>
              )}
            </div>
            <ListaDeErrores errores={l.errores} />
          </div>
        </div>
      </EstadoDeConsulta>
    </fieldset>
  )
}
