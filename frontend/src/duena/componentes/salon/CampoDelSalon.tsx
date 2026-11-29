// Un campo de "Mi salon" con su ayuda y cuantas letras lleva de su maximo.

import type { CampoDeSalon } from '../../features/salon/BorradorDeSalon.ts'

interface Props {
  definicion: CampoDeSalon
  valor: string
  deshabilitado: boolean
  onCambiar: (valor: string) => void
}

export function CampoDelSalon({ definicion, valor, deshabilitado, onCambiar }: Props) {
  const { campo, etiqueta, ayuda, maximo, multilinea, prefijo } = definicion
  const id = `salon-${campo}`
  const propiedades = {
    id,
    'aria-describedby': `${id}-ayuda`,
    maxLength: maximo,
    disabled: deshabilitado,
    value: valor,
  }

  const control = multilinea ? (
    <textarea {...propiedades} onChange={(evento) => onCambiar(evento.target.value)} />
  ) : (
    <input {...propiedades} onChange={(evento) => onCambiar(evento.target.value)} />
  )

  return (
    <div className="campo-panel">
      <label htmlFor={id}>{etiqueta}</label>
      {prefijo ? (
        <div className="campo-panel__con-prefijo">
          <span className="campo-panel__prefijo" aria-hidden="true">
            {prefijo}
          </span>
          {control}
        </div>
      ) : (
        control
      )}
      <p id={`${id}-ayuda`} className="campo-panel__ayuda campo-panel__ayuda--con-contador">
        <span>{ayuda}</span>
        <span className="campo-panel__contador">
          {valor.length}/{maximo}
        </span>
      </p>
    </div>
  )
}
