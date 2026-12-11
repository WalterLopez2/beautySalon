// El servicio que la clienta pide desde una tarjeta de "Servicios" para
// reservarlo. Cada toque crea un pedido nuevo: asi, pedir otra vez el mismo
// servicio lo vuelve a elegir aunque la clienta lo haya cambiado en Reservar.

import type { Servicio } from '../../../compartido/dominio/Servicio.ts'

export interface PedidoDeServicio {
  readonly servicio: Servicio
}
