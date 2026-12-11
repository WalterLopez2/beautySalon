// JSON de una cita: lleva la lista de servicios para que la clienta y la duena
// vean todo lo que se agendo, ademas del total.

import { describe, expect, it } from 'vitest';
import { aCitaDTO } from '../../src/compartido/citas/presentacion';
import type { CitaRegistrada } from '../../src/compartido/citas/repositorioCitas';

const cita: CitaRegistrada = {
  id: 41,
  servicioId: 2,
  servicioNombre: 'Pedicure + Manicura',
  servicios: [
    { id: 2, nombre: 'Pedicure', duracionMin: 75, precio: 300 },
    { id: 1, nombre: 'Manicura', duracionMin: 60, precio: 250 },
  ],
  fecha: '2026-12-01',
  inicio: '10:00',
  duracionMin: 135,
  estado: 'pendiente',
  precio: 550,
  nombreEscrito: 'Ana',
  clienta: { id: 7, nombre: 'Ana', telefono: '99990000', correo: null },
};

describe('aCitaDTO', () => {
  it('incluye cada servicio y el total, sin datos de la clienta', () => {
    const dto = aCitaDTO(cita);

    expect(dto).toMatchObject({ servicioNombre: 'Pedicure + Manicura', duracionMin: 135, precio: 550 });
    expect(dto.servicios).toEqual(cita.servicios);
    expect(JSON.stringify(dto)).not.toContain('99990000');
  });
});
