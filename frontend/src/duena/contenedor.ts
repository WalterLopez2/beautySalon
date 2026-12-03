// Composicion de dependencias del panel de la duena. Es el unico archivo de
// `duena/` que decide implementaciones concretas; el resto recibe interfaces.
// La sesion viaja sola en una cookie, asi que al iniciar o cerrar sesion no
// hay que reconstruir nada.

import { URL_DE_LA_API } from '../compartido/configuracion.ts'
import { ClienteHttp } from '../compartido/http/clienteHttp.ts'
import { AgendarCitaManual } from './features/agenda/AgendarCitaManual.ts'
import { CambiarEstadoDeCita } from './features/agenda/CambiarEstadoDeCita.ts'
import { RepositorioAgendaHttp } from './features/agenda/repositorioAgenda.ts'
import type { RepositorioAgenda } from './features/agenda/repositorioAgenda.ts'
import { CrearBloqueo } from './features/bloqueos/CrearBloqueo.ts'
import { RepositorioBloqueosHttp } from './features/bloqueos/repositorioBloqueos.ts'
import type { RepositorioBloqueos } from './features/bloqueos/repositorioBloqueos.ts'
import { GuardarServicio } from './features/catalogo/GuardarServicio.ts'
import { RepositorioCatalogoHttp } from './features/catalogo/repositorioCatalogo.ts'
import type { RepositorioCatalogo } from './features/catalogo/repositorioCatalogo.ts'
import { RepositorioClientasHttp } from './features/clientas/repositorioClientas.ts'
import type { RepositorioClientas } from './features/clientas/repositorioClientas.ts'
import { GuardarHorario } from './features/horario/GuardarHorario.ts'
import { RepositorioHorarioHttp } from './features/horario/repositorioHorario.ts'
import { GuardarPregunta } from './features/preguntas/GuardarPregunta.ts'
import { RepositorioPreguntasHttp } from './features/preguntas/repositorioPreguntas.ts'
import type { RepositorioPreguntas } from './features/preguntas/repositorioPreguntas.ts'
import type { RepositorioHorario } from './features/horario/repositorioHorario.ts'
import { GuardarSalon } from './features/salon/GuardarSalon.ts'
import { CambiarLogo } from './features/salon/logo/CambiarLogo.ts'
import { redibujarEnElNavegador } from './features/salon/logo/redibujarLogo.ts'
import { RepositorioLogoHttp } from './features/salon/logo/repositorioLogo.ts'
import type { RepositorioLogo } from './features/salon/logo/repositorioLogo.ts'
import { RepositorioSalonHttp } from './features/salon/repositorioSalon.ts'
import type { RepositorioSalon } from './features/salon/repositorioSalon.ts'
import { AvisosDeSesion } from './features/sesion/avisosDeSesion.ts'
import { CerrarSesion } from './features/sesion/CerrarSesion.ts'
import { RecuperarSesion } from './features/sesion/RecuperarSesion.ts'
import { IniciarSesion } from './features/sesion/IniciarSesion.ts'
import { RepositorioSesionHttp } from './features/sesion/repositorioSesion.ts'

export interface ContenedorDuena {
  avisosDeSesion: AvisosDeSesion
  iniciarSesion: IniciarSesion
  recuperarSesion: RecuperarSesion
  cerrarSesion: CerrarSesion
  repositorioAgenda: RepositorioAgenda
  cambiarEstadoDeCita: CambiarEstadoDeCita
  agendarCitaManual: AgendarCitaManual
  repositorioClientas: RepositorioClientas
  repositorioCatalogo: RepositorioCatalogo
  guardarServicio: GuardarServicio
  repositorioSalon: RepositorioSalon
  guardarSalon: GuardarSalon
  repositorioHorario: RepositorioHorario
  guardarHorario: GuardarHorario
  repositorioBloqueos: RepositorioBloqueos
  crearBloqueo: CrearBloqueo
  repositorioPreguntas: RepositorioPreguntas
  guardarPregunta: GuardarPregunta
  repositorioLogo: RepositorioLogo
  cambiarLogo: CambiarLogo
}

function crearContenedor(urlBase: string): ContenedorDuena {
  const avisosDeSesion = new AvisosDeSesion()
  // Al entrar, recuperar o salir, un 401 es una respuesta normal ("no hay
  // sesion"). En el resto del panel significa que se perdio: se vuelve al login.
  const repositorioSesion = new RepositorioSesionHttp(new ClienteHttp(urlBase))
  const http = new ClienteHttp(urlBase, () => avisosDeSesion.avisarQueSePerdio())
  const repositorioAgenda = new RepositorioAgendaHttp(http)
  const repositorioCatalogo = new RepositorioCatalogoHttp(http)
  const repositorioSalon = new RepositorioSalonHttp(http)
  const repositorioHorario = new RepositorioHorarioHttp(http)
  const repositorioBloqueos = new RepositorioBloqueosHttp(http)
  const repositorioPreguntas = new RepositorioPreguntasHttp(http)
  const repositorioLogo = new RepositorioLogoHttp(http)

  return {
    avisosDeSesion,
    iniciarSesion: new IniciarSesion(repositorioSesion),
    recuperarSesion: new RecuperarSesion(repositorioSesion),
    cerrarSesion: new CerrarSesion(repositorioSesion),
    repositorioAgenda,
    cambiarEstadoDeCita: new CambiarEstadoDeCita(repositorioAgenda),
    agendarCitaManual: new AgendarCitaManual(repositorioAgenda),
    repositorioClientas: new RepositorioClientasHttp(http),
    repositorioCatalogo,
    guardarServicio: new GuardarServicio(repositorioCatalogo),
    repositorioSalon,
    guardarSalon: new GuardarSalon(repositorioSalon),
    repositorioHorario,
    guardarHorario: new GuardarHorario(repositorioHorario),
    repositorioBloqueos,
    crearBloqueo: new CrearBloqueo(repositorioBloqueos),
    repositorioPreguntas,
    guardarPregunta: new GuardarPregunta(repositorioPreguntas),
    repositorioLogo,
    cambiarLogo: new CambiarLogo(repositorioLogo, redibujarEnElNavegador),
  }
}

export const contenedorDuena = crearContenedor(URL_DE_LA_API)
