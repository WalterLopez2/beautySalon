import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { registrarServiceWorker } from './compartido/utils/serviceWorker.ts'
import { vistaDeLaRuta } from './compartido/utils/rutas.ts'
import { almacenDelNavegador, aplicarTema, leerPreferencia } from './duena/features/tema/PreferenciaDeTema.ts'

// El tema del panel se aplica ANTES de dibujar: asi no parpadea el tema
// equivocado mientras carga. La pagina publica sigue al equipo.
if (vistaDeLaRuta(window.location.pathname) === 'duena') {
  aplicarTema(document.documentElement, leerPreferencia(almacenDelNavegador()))
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

registrarServiceWorker()
