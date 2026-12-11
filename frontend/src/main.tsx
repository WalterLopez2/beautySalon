import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { registrarServiceWorker } from './compartido/utils/serviceWorker.ts'
import { vistaDeLaRuta } from './compartido/utils/rutas.ts'
import {
  almacenDelNavegador,
  aplicarTema,
  leerPreferencia,
  lugarDelTema,
} from './compartido/dominio/PreferenciaDeTema.ts'

// El tema elegido se aplica ANTES de dibujar: asi no parpadea el tema
// equivocado mientras carga. La pagina y el panel tienen cada uno el suyo.
const lugar = lugarDelTema(vistaDeLaRuta(window.location.pathname))
aplicarTema(document.documentElement, leerPreferencia(almacenDelNavegador(), lugar))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

registrarServiceWorker()
