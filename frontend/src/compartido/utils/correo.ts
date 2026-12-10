// Formato minimo de un correo, con la misma regla que el backend:
// algo@dominio.algo, sin espacios y con una sola arroba. Sin expresion regular
// con retroceso, para que un texto largo no trabe la pagina (ReDoS).

const ESPACIO = /\s/

export function esCorreoValido(correo: string): boolean {
  const [usuario, dominio, ...sobra] = correo.split('@')
  if (sobra.length > 0 || !usuario || !dominio || ESPACIO.test(correo)) return false
  // Un punto con al menos un caracter antes y otro despues.
  return dominio.slice(1, -1).includes('.')
}
