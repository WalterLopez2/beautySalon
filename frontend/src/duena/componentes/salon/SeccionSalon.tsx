// "Mi salon": todo lo que la pagina publica dice del negocio, con una vista
// previa que cambia mientras la duena escribe.

import type { FormEvent } from 'react'
import { ListaDeErrores } from '../../../compartido/componentes/ListaDeErrores.tsx'
import { direccionDelLogo } from '../../../compartido/utils/logo.ts'
import { GRUPOS_DEL_SALON } from '../../features/salon/BorradorDeSalon.ts'
import { useInformacionDelSalon } from '../../hooks/useInformacionDelSalon.ts'
import { useLogoDelSalon } from '../../hooks/useLogoDelSalon.ts'
import { EstadoDeConsulta } from '../EstadoDeConsulta.tsx'
import { CampoDelLogo } from './CampoDelLogo.tsx'
import { CampoDelSalon } from './CampoDelSalon.tsx'
import { VistaPreviaDelSalon } from './VistaPreviaDelSalon.tsx'

export function SeccionSalon() {
  const s = useInformacionDelSalon()
  const borrador = s.borrador
  // Uno solo para el campo y la vista previa: al subir otro, cambian los dos.
  const logo = useLogoDelSalon()

  function enviar(evento: FormEvent<HTMLFormElement>): void {
    evento.preventDefault()
    void s.guardar()
  }

  return (
    <section aria-labelledby="titulo-salon">
      <h2 id="titulo-salon">Mi salon</h2>
      <p className="seccion-panel__introduccion">Esto es lo que ven las clientas en tu pagina.</p>

      <EstadoDeConsulta cargando={s.cargando || !borrador} error={s.error} onReintentar={s.recargar}>
        {borrador && (
          <div className="mi-salon">
            <div className="mi-salon__columna">
              {/* El logo se guarda solo, al elegirlo: queda fuera del formulario. */}
              <CampoDelLogo logo={logo} />
              <form className="mi-salon__formulario" onSubmit={enviar} noValidate>
                {GRUPOS_DEL_SALON.map((grupo) => (
                  <fieldset key={grupo.titulo} className="grupo-panel">
                    <legend className="grupo-panel__titulo">{grupo.titulo}</legend>
                    {grupo.campos.map((definicion) => (
                      <CampoDelSalon
                        key={definicion.campo}
                        definicion={definicion}
                        valor={borrador.campos[definicion.campo]}
                        deshabilitado={s.guardando}
                        onCambiar={(valor) => s.cambiar({ [definicion.campo]: valor })}
                      />
                    ))}
                  </fieldset>
                ))}

                <ListaDeErrores errores={s.errores} />

                <div className="acciones-panel acciones-panel--fija">
                  <button
                    type="submit"
                    className="boton-principal"
                    disabled={s.guardando || !s.hayCambiosSinGuardar}
                  >
                    {s.guardando ? 'Guardando...' : 'Guardar mi salon'}
                  </button>
                  {s.seGuardo && (
                    <p className="acciones-panel__aviso" role="status">
                      Guardado. Las clientas lo veran al abrir la pagina.
                    </p>
                  )}
                </div>
              </form>
            </div>

            <VistaPreviaDelSalon
              vista={borrador.vistaPrevia()}
              logo={logo.version && direccionDelLogo(logo.version)}
            />
          </div>
        )}
      </EstadoDeConsulta>
    </section>
  )
}
