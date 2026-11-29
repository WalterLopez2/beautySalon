// Adaptador del navegador: redibuja la imagen en un lienzo y la exporta de
// nuevo. Asi lo que se sube es solo el dibujo: sin datos ocultos (la ubicacion
// GPS o el modelo del celular que guarda una foto) y sin nada escondido detras
// de la imagen. De paso queda chica y liviana.

import { medidasAjustadas } from './ArchivoDelLogo.ts'

export type Redibujador = (archivo: Blob) => Promise<Blob>

// WebP mantiene la transparencia y pesa poco. Si el navegador no sabe crear
// WebP, entrega PNG (tambien permitido).
const FORMATO = 'image/webp'
const CALIDAD = 0.9

export class ImagenIlegible extends Error {
  constructor() {
    super('No se pudo leer la imagen. Proba con otra.')
    this.name = 'ImagenIlegible'
  }
}

export const redibujarEnElNavegador: Redibujador = async (archivo) => {
  const imagen = await createImageBitmap(archivo).catch(() => {
    throw new ImagenIlegible()
  })
  try {
    const { ancho, alto } = medidasAjustadas({ ancho: imagen.width, alto: imagen.height })
    const lienzo = document.createElement('canvas')
    lienzo.width = ancho
    lienzo.height = alto
    const contexto = lienzo.getContext('2d')
    if (!contexto) throw new ImagenIlegible()
    contexto.drawImage(imagen, 0, 0, ancho, alto)
    return await exportar(lienzo)
  } finally {
    imagen.close()
  }
}

function exportar(lienzo: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolver, rechazar) => {
    lienzo.toBlob((imagen) => (imagen ? resolver(imagen) : rechazar(new ImagenIlegible())), FORMATO, CALIDAD)
  })
}
