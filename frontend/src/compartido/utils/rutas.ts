// Que vista corresponde a cada direccion. La pagina solo tiene dos: la
// publica (/) y el panel de la duena (/panel y lo que cuelga de el). Cualquier
// otra es "no encontrada".
//
// El servidor aplica la misma regla y responde 404 a lo demas
// (backend/src/compartido/http/paginaCompilada.ts): si se agrega una ruta,
// va en los dos lados.

export type Vista = 'clienta' | 'duena' | 'no-encontrada'

const RUTA_DEL_PANEL = '/panel'
const RUTAS_DE_LA_CLIENTA: readonly string[] = ['/', '/index.html']
// El panel tiene su propio HTML (panel.html), que tambien se puede abrir por su nombre.
const PANEL_POR_SU_ARCHIVO = '/panel.html'

export function vistaDeLaRuta(ruta: string): Vista {
  if (RUTAS_DE_LA_CLIENTA.includes(ruta)) return 'clienta'
  // "/panelx" no es el panel: tiene que ser /panel o /panel/...
  if (ruta === RUTA_DEL_PANEL || ruta === PANEL_POR_SU_ARCHIVO || ruta.startsWith(`${RUTA_DEL_PANEL}/`)) return 'duena'
  return 'no-encontrada'
}
