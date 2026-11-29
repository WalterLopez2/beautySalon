// Un campo de "Mi salon" con su ayuda y cuantas letras lleva de su maximo.

import type { CampoDeSalon } from '../../features/salon/BorradorDeSalon.ts'

interface Props {
  definicion: CampoDeSalon
  valor: string
  deshabilitado: boolean
  onCambiar: (valor: string) => void
}

export function CampoDelSalon({ definicion, valor, deshabilitado, onCambiar }: Props) {
  const { campo, etiqueta, ayuda, maximo } = definicion
  const id = `salon-${campo}`
  const propiedades = {
    id,
    'aria-describedby': `${id}-ayuda`,
    maxLength: maximo,
    disabled: deshabilitado,
    value: valor,
  }

  return (
    <div className="campo-panel">
      <label htmlFor={id}>{etiqueta}</label>
      {campo === 'descripcion' ? (
        <textarea {...propiedades} onChange={(evento) => onCambiar(evento.target.value)} />
      ) : (
        <input {...propiedades} onChange={(evento) => onCambiar(evento.target.value)} />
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
