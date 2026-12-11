// @vitest-environment jsdom
//
// Prueba de componente del formulario de cita manual: la duena puede marcar
// varios servicios para la misma clienta y ve cuanto dura y cuesta todo junto.
// Sin logica propia: lo que se marca y el total salen de BorradorDeCitaManual.

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Servicio } from '../../../../src/compartido/dominio/Servicio.ts'
import { FormularioDeCitaManual } from '../../../../src/duena/componentes/agenda/FormularioDeCitaManual.tsx'
import { BorradorDeCitaManual } from '../../../../src/duena/features/agenda/BorradorDeCitaManual.ts'
import { ServicioDelPanel } from '../../../../src/duena/features/catalogo/ServicioDelPanel.ts'

const servicios = [
  new ServicioDelPanel(new Servicio(3, 'Corte', '', 250, 45, 'Cabello'), true),
  new ServicioDelPanel(new Servicio(5, 'Manicure', '', 300, 60, 'Unas'), true),
]

function dibujar(borrador = BorradorDeCitaManual.vacio('2026-11-26')) {
  const onCambiar = vi.fn()
  render(
    <FormularioDeCitaManual
      borrador={borrador}
      servicios={servicios}
      guardando={false}
      errores={[]}
      onCambiar={onCambiar}
      onEnviar={() => {}}
      onCancelar={() => {}}
    />,
  )
  return { onCambiar }
}

afterEach(cleanup)

describe('FormularioDeCitaManual', () => {
  it('cada servicio activo se puede marcar', () => {
    dibujar()

    expect(screen.getByRole('group', { name: 'Servicios' })).toBeTruthy()
    expect(screen.getAllByRole('checkbox')).toHaveLength(2)
  })

  it('al marcar un servicio lo agrega a los elegidos', () => {
    const { onCambiar } = dibujar(BorradorDeCitaManual.vacio('2026-11-26').alternarServicio(5))

    fireEvent.click(screen.getByRole('checkbox', { name: /Corte/ }))

    expect(onCambiar.mock.calls[0][0].campos.servicioIds).toEqual([5, 3])
  })

  it('muestra los elegidos marcados y el total en el orden en que se hacen', () => {
    dibujar(BorradorDeCitaManual.vacio('2026-11-26').alternarServicio(5).alternarServicio(3))

    expect((screen.getByRole('checkbox', { name: /Manicure/ }) as HTMLInputElement).checked).toBe(true)
    // Los lempiras llevan un espacio que no se corta entre la L y el numero.
    expect(screen.getByRole('status').textContent?.replace(/\s/g, ' ')).toBe('Manicure + Corte · 1 h 45 min · L 550.00')
  })

  it('sin servicios elegidos no muestra total', () => {
    dibujar()

    expect(screen.queryByRole('status')).toBeNull()
  })
})
