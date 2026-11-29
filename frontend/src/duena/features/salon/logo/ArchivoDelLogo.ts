// Reglas del archivo que la duena elige como logo, antes de redibujarlo.
// Logica pura: se prueba sin navegador.

// Los mismos que acepta el backend. Nunca SVG: puede llevar JavaScript.
export const TIPOS_DE_IMAGEN = ['image/png', 'image/jpeg', 'image/webp'] as const

// La foto original puede ser grande (la de un celular); se achica al redibujarla.
export const PESO_MAXIMO_DEL_ARCHIVO = 15 * 1024 * 1024
// Lo que acepta el backend, ya redibujado.
export const PESO_MAXIMO_DEL_LOGO = 300 * 1024
// Sobra para el encabezado y una pantalla de alta resolucion.
export const LADO_MAXIMO_DEL_LOGO = 512

export interface Medidas {
  ancho: number
  alto: number
}

export function erroresDelArchivo({ type, size }: Pick<Blob, 'type' | 'size'>): string[] {
  if (!(TIPOS_DE_IMAGEN as readonly string[]).includes(type)) {
    return ['Elegi una imagen PNG, JPG o WebP.']
  }
  if (size > PESO_MAXIMO_DEL_ARCHIVO) {
    return [`La imagen pesa mas de ${PESO_MAXIMO_DEL_ARCHIVO / 1024 / 1024} MB. Elegi una mas liviana.`]
  }
  return []
}

// Achica sin deformar hasta que el lado mas largo mida `maximo`. Nunca agranda.
export function medidasAjustadas({ ancho, alto }: Medidas, maximo = LADO_MAXIMO_DEL_LOGO): Medidas {
  const escala = Math.min(1, maximo / Math.max(ancho, alto))
  return {
    ancho: Math.max(1, Math.round(ancho * escala)),
    alto: Math.max(1, Math.round(alto * escala)),
  }
}
