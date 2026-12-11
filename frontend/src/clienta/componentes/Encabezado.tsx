// Barra superior fija con la marca, los enlaces a cada seccion y el tema.
// Solo presentacion: la marca y el logo los pone la duena en el panel, y la
// seccion actual la calcula useSeccionActual.

import { SelectorDeTema } from '../../compartido/componentes/SelectorDeTema.tsx'
import { ENLACES_DEL_MENU, SECCIONES } from './secciones.ts'

interface Props {
  marca: string
  logo: string | null // direccion de la imagen; sin logo se muestra la marca
  seccionActual: string | null // la que esta mirando la clienta; null en la portada
}

export function Encabezado({ marca, logo, seccionActual }: Props) {
  return (
    <nav className="encabezado" aria-label="Principal">
      <div className="contenedor encabezado__contenido">
        {logo ? (
          // El nombre como texto alternativo: lo lee el lector de pantalla y
          // se ve si la imagen no carga.
          <img className="encabezado__logo" src={logo} alt={marca || 'Logo del salon'} />
        ) : (
          <span className="encabezado__marca">{marca}</span>
        )}

        <ul className="encabezado__enlaces">
          {ENLACES_DEL_MENU.map((enlace) => (
            <li key={enlace.id}>
              <a href={`#${enlace.id}`} aria-current={enlace.id === seccionActual ? 'location' : undefined}>
                {enlace.texto}
              </a>
            </li>
          ))}
        </ul>

        <div className="encabezado__acciones">
          <SelectorDeTema lugar="pagina" />
          <a className="boton boton--chico" href={`#${SECCIONES.reservar}`}>
            Agendar
          </a>
        </div>
      </div>
    </nav>
  )
}
