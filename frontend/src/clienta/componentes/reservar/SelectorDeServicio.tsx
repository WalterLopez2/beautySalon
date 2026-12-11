// Paso "Elige tu servicio": los servicios agrupados por categoria, con filtro,
// para elegir uno o varios. Cada uno es una casilla nativa escondida a la
// vista (no a los lectores de pantalla) dentro de una fila con el nombre, la
// duracion, el precio y un circulo que se vuelve check. Al llegar al maximo
// de la duena se apagan los que faltan.

import { useState } from 'react'
import type { CatalogoServicios } from '../../../compartido/dominio/CatalogoServicios.ts'
import type { Servicio } from '../../../compartido/dominio/Servicio.ts'
import { formatearCantidadDeServicios } from '../../../compartido/utils/formato.ts'
import { FiltroDeCategorias } from '../servicios/FiltroDeCategorias.tsx'

interface Props {
  catalogo: CatalogoServicios
  elegidos: readonly Servicio[]
  maximo: number // lo pone la duena en el panel
  alAlternar: (servicio: Servicio) => void
}

export function SelectorDeServicio({ catalogo, elegidos, maximo, alAlternar }: Props) {
  const [categoria, setCategoria] = useState<string | null>(null)
  const estaElegido = (servicio: Servicio) => elegidos.some((elegido) => elegido.id === servicio.id)
  const lleno = elegidos.length >= maximo
  const visibles = categoria ? catalogo.filtrarPorCategoria(categoria) : catalogo

  return (
    <>
      <p className="paso__ayuda">{maximo === 1 ? 'Elige un servicio.' : `Puedes elegir hasta ${maximo} servicios.`}</p>
      <FiltroDeCategorias categorias={catalogo.categorias()} seleccionada={categoria} alSeleccionar={setCategoria} />

      {visibles.agrupadosPorCategoria().map(({ categoria: nombre, servicios }) => (
        <div key={nombre} className="grupo-de-servicios" role="group" aria-label={nombre}>
          <h4 className="grupo-de-servicios__titulo">
            {nombre}
            <span className="grupo-de-servicios__cantidad">{formatearCantidadDeServicios(servicios.length)}</span>
          </h4>
          <div className="opciones-servicio">
            {servicios.map((servicio) => (
              <label key={servicio.id} className="opcion-servicio">
                <input
                  type="checkbox"
                  checked={estaElegido(servicio)}
                  disabled={lleno && !estaElegido(servicio)}
                  onChange={() => alAlternar(servicio)}
                />
                <span className="opcion-servicio__texto">
                  <span className="opcion-servicio__nombre">{servicio.nombre}</span>
                  <span className="opcion-servicio__duracion">{servicio.duracionFormateada()}</span>
                </span>
                <span className="opcion-servicio__precio">{servicio.precioFormateado()}</span>
                <span className="opcion-servicio__marca" aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                </span>
              </label>
            ))}
          </div>
        </div>
      ))}
    </>
  )
}
