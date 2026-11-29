// Misma regla que el backend: de cada red se guarda solo el usuario (sin @ ni
// enlace), con letras, numeros, punto y guion bajo.

export type RedSocial = 'instagram' | 'facebook' | 'tiktok'

export const REDES_SOCIALES: readonly RedSocial[] = ['instagram', 'facebook', 'tiktok']

// El largo maximo de usuario que acepta cada red (igual que el backend).
export const LARGO_DE_USUARIO: Record<RedSocial, number> = {
  instagram: 30,
  facebook: 50,
  tiktok: 24,
}

export const NOMBRE_DE_LA_RED: Record<RedSocial, string> = {
  instagram: 'Instagram',
  facebook: 'Facebook',
  tiktok: 'TikTok',
}

const CARACTERES_DE_USUARIO = /^[A-Za-z0-9._]+$/

// La duena lo escribe como lo ve en la aplicacion: "@salon.delmy".
export function limpiarUsuario(texto: string): string {
  return texto.trim().replace(/^@+/, '')
}

export function esUsuarioValido(red: RedSocial, usuario: string): boolean {
  return CARACTERES_DE_USUARIO.test(usuario) && usuario.length <= LARGO_DE_USUARIO[red]
}

// El dominio de cada red esta fijo aqui: lo guardado es solo el usuario, asi
// que el enlace nunca puede llevar a otro sitio.
const PERFIL_EN_LA_RED: Record<RedSocial, string> = {
  instagram: 'https://www.instagram.com/',
  facebook: 'https://www.facebook.com/',
  tiktok: 'https://www.tiktok.com/@',
}

export function enlaceDeRed(red: RedSocial, usuario: string): string {
  return PERFIL_EN_LA_RED[red] + encodeURIComponent(usuario)
}

export function usuarioInvalido(red: RedSocial): string {
  return (
    `El usuario de ${NOMBRE_DE_LA_RED[red]} solo puede tener letras, numeros, punto y guion bajo ` +
    `(maximo ${LARGO_DE_USUARIO[red]}). Escribe solo el usuario, sin el enlace.`
  )
}
