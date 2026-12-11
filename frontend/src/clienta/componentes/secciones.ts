// Identificadores de las secciones de la pagina publica. El menu enlaza a
// estos ids y cada seccion los usa: un solo lugar para no desincronizarlos.

export const SECCIONES = {
  servicios: 'servicios',
  esencia: 'esencia',
  reservar: 'reservar',
  misCitas: 'mis-citas',
  preguntas: 'preguntas',
} as const

export const ENLACES_DEL_MENU: ReadonlyArray<{ id: string; texto: string }> = [
  { id: SECCIONES.servicios, texto: 'Servicios' },
  { id: SECCIONES.reservar, texto: 'Reservar' },
  { id: SECCIONES.misCitas, texto: 'Mis citas' },
]

// Las secciones del menu, en el orden de la pagina.
export const IDS_DEL_MENU: readonly string[] = ENLACES_DEL_MENU.map((enlace) => enlace.id)
