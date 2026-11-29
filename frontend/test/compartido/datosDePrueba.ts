// Datos de prueba compartidos (patron "Test Data Builder"): una cita valida por
// defecto, y cada prueba cambia solo lo que le importa. Asi las pruebas no
// repiten DTO enteros y se lee a simple vista que dato decide el resultado.

import type { CitaDelPanelDTO, ClientaDTO } from '../../src/compartido/tipos/api.ts'

export const clientaDePrueba: ClientaDTO = {
  id: 1,
  nombre: 'Maria Lopez',
  telefono: '99887766',
  correo: null,
}

export function citaDePrueba(cambios: Partial<CitaDelPanelDTO> = {}): CitaDelPanelDTO {
  return {
    id: 1,
    servicioId: 1,
    servicioNombre: 'Corte',
    fecha: '2026-11-26',
    inicio: '10:00',
    duracionMin: 60,
    estado: 'confirmada',
    precio: 300,
    nombreEscrito: clientaDePrueba.nombre,
    clienta: clientaDePrueba,
    ...cambios,
  }
}
