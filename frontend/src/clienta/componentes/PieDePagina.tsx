// Pie con los datos que la duena escribio en el panel: el nombre y el eslogan,
// el horario de hoy, el contacto y los enlaces a cada seccion.

import { formatearTelefono } from '../../compartido/utils/telefono.ts'
import { formatearHora } from '../../compartido/utils/formato.ts'
import { enlaceDeWhatsApp } from '../../compartido/utils/whatsapp.ts'
import type { Salon } from '../features/salon/Salon.ts'
import { RedesDelSalon } from './RedesDelSalon.tsx'
import { ENLACES_DEL_MENU, SECCIONES } from './secciones.ts'

interface Props {
  salon: Salon | null
}

export function PieDePagina({ salon }: Props) {
  return (
    <footer className="pie">
      <div className="contenedor pie__columnas">
        <div className="pie__columna">
          {salon?.nombre && <span className="pie__marca">{salon.nombre}</span>}
          {salon?.eslogan && <p>{salon.eslogan}</p>}
        </div>

        {salon && <HorarioDeHoy salon={salon} />}

        {salon && <ContactoDelPie salon={salon} />}

        <nav className="pie__columna" aria-label="Secciones">
          <h2 className="pie__titulo">La pagina</h2>
          <ul className="pie__enlaces">
            {ENLACES_DEL_MENU.map((enlace) => (
              <li key={enlace.id}>
                <a href={`#${enlace.id}`}>{enlace.texto}</a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  )
}

// WhatsApp, direccion y redes: lo que la duena haya llenado. Sin nada, no sale.
function ContactoDelPie({ salon }: { salon: Salon }) {
  const enlaceDelMapa = salon.enlaceDelMapa()
  if (!salon.telefono && !enlaceDelMapa && salon.redes.length === 0) return null

  return (
    <div className="pie__columna">
      <h2 className="pie__titulo">Contacto</h2>
      {salon.telefono && (
        <a className="contacto" href={enlaceDeWhatsApp(salon.telefono)} target="_blank" rel="noreferrer">
          WhatsApp {formatearTelefono(salon.telefono)}
        </a>
      )}
      {enlaceDelMapa && (
        <address className="pie__direccion">
          {salon.direccion}
          <a className="pie__enlace" href={enlaceDelMapa} target="_blank" rel="noreferrer">
            Ver en el mapa
          </a>
        </address>
      )}
      <RedesDelSalon redes={salon.redes} nombreDelSalon={salon.nombre} />
    </div>
  )
}

// Solo el dia de hoy; el horario completo esta en la seccion Reservar.
function HorarioDeHoy({ salon }: { salon: Salon }) {
  if (!salon.plazo || salon.horario.estaVacio()) return null
  const horas = salon.horario.horasDe(salon.plazo.primeraFecha)

  return (
    <div className="pie__columna">
      <h2 className="pie__titulo">Hoy</h2>
      <p>{horas ? `${formatearHora(horas.apertura)} - ${formatearHora(horas.cierre)}` : 'Cerrado'}</p>
      <a className="pie__enlace" href={`#${SECCIONES.reservar}`}>
        Ver el horario de la semana
      </a>
    </div>
  )
}
