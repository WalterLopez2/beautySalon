// Asi se veria la portada de la pagina con lo que la duena va escribiendo.
// Es una imagen de referencia: no tiene enlaces ni botones que funcionen.

import { formatearTelefono } from '../../../compartido/utils/telefono.ts'
import type { VistaPreviaDelSalon as Vista } from '../../features/salon/BorradorDeSalon.ts'

interface Props {
  vista: Vista
  logo: string | null // direccion de la imagen; sin logo, la marca en texto
}

export function VistaPreviaDelSalon({ vista, logo }: Props) {
  return (
    <aside className="vista-previa" aria-labelledby="titulo-vista-previa">
      <h3 id="titulo-vista-previa" className="vista-previa__titulo">
        Asi se ve tu pagina
      </h3>
      <div className="vista-previa__pagina">
        <div className="vista-previa__barra">
          {logo ? (
            <img className="vista-previa__logo" src={logo} alt={vista.marca || 'Logo del salon'} />
          ) : (
            <span className="vista-previa__marca">{vista.marca || 'Tu salon'}</span>
          )}
          <span className="vista-previa__menu" aria-hidden="true" />
        </div>
        <div className="vista-previa__portada">
          <p className="vista-previa__eslogan">{vista.titulo}</p>
          {vista.descripcion && <p className="vista-previa__descripcion">{vista.descripcion}</p>}
          <span className="vista-previa__boton" aria-hidden="true">
            Reservar mi cita
          </span>
        </div>
        <p className="vista-previa__contacto">
          {vista.telefono
            ? `WhatsApp ${formatearTelefono(vista.telefono)}`
            : 'Sin WhatsApp: no sale el boton de contacto'}
        </p>
      </div>
    </aside>
  )
}
