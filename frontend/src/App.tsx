// Elige la vista segun la direccion: / es la pagina publica de la clienta,
// /panel el panel de la duena y cualquier otra, "no encontrada" (la regla vive
// en compartido/utils/rutas.ts).
//
// Cada vista se carga por separado (lazy): quien visita la pagina publica no
// descarga el codigo del panel, y viceversa.

import { lazy, Suspense } from 'react'
import './App.css'
import { LimiteDeError } from './compartido/componentes/LimiteDeError.tsx'
import { PaginaNoEncontrada } from './compartido/componentes/PaginaNoEncontrada.tsx'
import { vistaDeLaRuta, type Vista } from './compartido/utils/rutas.ts'

const VistaClienta = lazy(() => import('./clienta/VistaClienta.tsx'))
const VistaDuena = lazy(() => import('./duena/VistaDuena.tsx'))

const VISTAS: Record<Vista, () => React.JSX.Element> = {
  clienta: () => <VistaClienta />,
  duena: () => <VistaDuena />,
  'no-encontrada': () => <PaginaNoEncontrada />,
}

function App() {
  const Vista = VISTAS[vistaDeLaRuta(window.location.pathname)]

  return (
    <LimiteDeError>
      <Suspense fallback={<p className="pantalla-de-carga" role="status">Cargando...</p>}>
        <Vista />
      </Suspense>
    </LimiteDeError>
  )
}

export default App
