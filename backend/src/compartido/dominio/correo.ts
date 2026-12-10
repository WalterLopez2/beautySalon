// Formato minimo de un correo: algo@dominio.algo, sin espacios y con una sola
// arroba. Se revisa sin expresion regular con retroceso: con un texto largo
// malicioso, /^[^\s@]+@[^\s@]+\.[^\s@]+$/ tardaba segundos y trababa la API
// (ReDoS). Esto recorre el texto unas pocas veces, siempre en tiempo lineal.

const ESPACIO = /\s/;

export function esCorreoValido(correo: string): boolean {
  const [usuario, dominio, ...sobra] = correo.split('@');
  if (sobra.length > 0 || !usuario || !dominio || ESPACIO.test(correo)) return false;
  // Un punto con al menos un caracter antes y otro despues.
  return dominio.slice(1, -1).includes('.');
}
