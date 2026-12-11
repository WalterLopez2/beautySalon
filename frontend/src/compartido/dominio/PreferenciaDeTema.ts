// Tema de la vista: Automatico (sigue al celular o la compu), Claro u Oscuro.
// Es una preferencia de vista: se recuerda en cada equipo, no en la cuenta.
// La pagina publica y el panel lo recuerdan por separado: si la duena deja su
// panel en Claro, la pagina sigue como la eligio la clienta en ese equipo.
// Si el navegador no deja guardar (modo privado, almacenamiento bloqueado),
// todo funciona igual y queda en Automatico.

import type { Vista } from '../utils/rutas.ts'

export type PreferenciaDeTema = 'automatico' | 'claro' | 'oscuro'

export const PREFERENCIAS_DE_TEMA: readonly PreferenciaDeTema[] = ['automatico', 'claro', 'oscuro']

// Un solo boton da la vuelta en el orden de PREFERENCIAS_DE_TEMA.
export function siguientePreferencia(actual: PreferenciaDeTema): PreferenciaDeTema {
  const posicion = PREFERENCIAS_DE_TEMA.indexOf(actual)
  return PREFERENCIAS_DE_TEMA[(posicion + 1) % PREFERENCIAS_DE_TEMA.length]
}

// Lo unico que se necesita del almacenamiento del navegador (localStorage).
export type Almacen = Pick<Storage, 'getItem' | 'setItem'>

export type LugarDelTema = 'pagina' | 'panel'

// El panel conserva su clave de siempre: nadie pierde lo que ya eligio.
const CLAVES: Record<LugarDelTema, string> = {
  pagina: 'tema-de-la-pagina',
  panel: 'tema-del-panel',
}

// El panel tiene su tema; la pagina publica y la de "no encontrada", el de la pagina.
export function lugarDelTema(vista: Vista): LugarDelTema {
  return vista === 'duena' ? 'panel' : 'pagina'
}

const POR_DEFECTO: PreferenciaDeTema = 'automatico'

function esPreferencia(valor: string | null): valor is PreferenciaDeTema {
  return PREFERENCIAS_DE_TEMA.includes(valor as PreferenciaDeTema)
}

export function leerPreferencia(almacen: Almacen | null, lugar: LugarDelTema): PreferenciaDeTema {
  try {
    const guardada = almacen?.getItem(CLAVES[lugar]) ?? null
    return esPreferencia(guardada) ? guardada : POR_DEFECTO
  } catch {
    return POR_DEFECTO
  }
}

export function guardarPreferencia(almacen: Almacen | null, lugar: LugarDelTema, preferencia: PreferenciaDeTema): void {
  try {
    almacen?.setItem(CLAVES[lugar], preferencia)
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
