// Tema del panel de la duena: Automatico (sigue al celular o la compu), Claro
// u Oscuro. Es una preferencia de vista: se recuerda en cada equipo, no en la
// cuenta. Si el navegador no deja guardar (modo privado, almacenamiento
// bloqueado), el panel funciona igual y queda en Automatico.

export type PreferenciaDeTema = 'automatico' | 'claro' | 'oscuro'

export const PREFERENCIAS_DE_TEMA: readonly PreferenciaDeTema[] = ['automatico', 'claro', 'oscuro']

// Un solo boton da la vuelta en el orden de PREFERENCIAS_DE_TEMA.
export function siguientePreferencia(actual: PreferenciaDeTema): PreferenciaDeTema {
  const posicion = PREFERENCIAS_DE_TEMA.indexOf(actual)
  return PREFERENCIAS_DE_TEMA[(posicion + 1) % PREFERENCIAS_DE_TEMA.length]
}

// Lo unico que se necesita del almacenamiento del navegador (localStorage).
export type Almacen = Pick<Storage, 'getItem' | 'setItem'>

const CLAVE = 'tema-del-panel'
const POR_DEFECTO: PreferenciaDeTema = 'automatico'

function esPreferencia(valor: string | null): valor is PreferenciaDeTema {
  return PREFERENCIAS_DE_TEMA.includes(valor as PreferenciaDeTema)
}

export function leerPreferencia(almacen: Almacen | null): PreferenciaDeTema {
  try {
    const guardada = almacen?.getItem(CLAVE) ?? null
    return esPreferencia(guardada) ? guardada : POR_DEFECTO
  } catch {
    return POR_DEFECTO
  }
}

export function guardarPreferencia(almacen: Almacen | null, preferencia: PreferenciaDeTema): void {
  try {
    almacen?.setItem(CLAVE, preferencia)
  } catch {
    // Sin poder guardar, la eleccion dura hasta cerrar la pagina.
  }
}

// El CSS cambia los colores segun <html data-tema>. Sin el atributo manda
// el equipo (prefers-color-scheme).
export function aplicarTema(raiz: HTMLElement, preferencia: PreferenciaDeTema): void {
  if (preferencia === 'automatico') {
    delete raiz.dataset.tema
  } else {
    raiz.dataset.tema = preferencia
  }
}

// El localStorage de este navegador, o null si ni siquiera se puede pedir
// (algunos navegadores lanzan un error al tocarlo con el almacenamiento bloqueado).
export function almacenDelNavegador(): Almacen | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}
