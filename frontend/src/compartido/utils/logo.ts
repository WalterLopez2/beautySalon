// Direccion de la imagen del logo. Lleva la version: cuando la duena sube otro
// logo cambia la direccion, asi el navegador puede guardar cada version para
// siempre sin mostrar nunca una vieja. La usan la pagina y el panel.

import { URL_DE_LA_API } from '../configuracion.ts'

export function direccionDelLogo(version: string): string {
  return `${URL_DE_LA_API}/salon/logo?v=${encodeURIComponent(version)}`
}
