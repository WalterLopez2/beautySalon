// Composicion de dependencias (el "cableado"). Es el unico archivo que crea
// implementaciones concretas; las rutas y los casos de uso reciben interfaces.
// En las pruebas, `crearApp` se arma con dobles en vez de esto.

import type { DependenciasDeLaApp } from './app';
import { AgendarCita } from './clienta/AgendarCita';
import { ConsultarAgendaDelDia } from './clienta/ConsultarAgendaDelDia';
import { ConsultarSalon } from './clienta/ConsultarSalon';
import type { BaseDeDatos } from './compartido/baseDeDatos/baseDeDatos';
import { RepositorioBloqueos } from './compartido/bloqueos/repositorioBloqueos';
import type { EjecutarEnTransaccion } from './compartido/citas/agendamiento';
import { RepositorioCitas } from './compartido/citas/repositorioCitas';
import { VencerCitasPendientes } from './compartido/citas/VencerCitasPendientes';
import { RepositorioClientes } from './compartido/clientes/repositorioClientes';
import { RepositorioHorario } from './compartido/horario/repositorioHorario';
import { RepositorioPreguntas } from './compartido/preguntas/repositorioPreguntas';
import { RepositorioLogo } from './compartido/salon/repositorioLogo';
import { RevisarSalud } from './compartido/salud/RevisarSalud';
import { RepositorioSalon } from './compartido/salon/repositorioSalon';
import { LimitadorPorIp } from './compartido/seguridad/LimitadorPorIp';
import { LIMITES } from './compartido/seguridad/limites';
import { RepositorioServicios } from './compartido/servicios/repositorioServicios';
import type { Configuracion } from './configuracion';
import { IniciarSesion } from './duena/autenticacion/IniciarSesion';
import { RepositorioUsuarias } from './duena/autenticacion/repositorioUsuarias';
import { EmisorDeTokens } from './duena/autenticacion/tokens';
import { CerrarSesion, VerificarSesion } from './duena/autenticacion/VerificarSesion';
import { CambiarEstadoDeCita } from './duena/CambiarEstadoDeCita';
import { AgendarCitaManual } from './duena/citas/AgendarCitaManual';
import { CrearBloqueo } from './duena/configuracion/CrearBloqueo';
import { GuardarHorario } from './duena/configuracion/GuardarHorario';
import { CrearPregunta } from './duena/preguntas/CrearPregunta';
import { OrdenarPreguntas } from './duena/preguntas/OrdenarPreguntas';

export function crearVencimientoDeCitas(baseDeDatos: BaseDeDatos): VencerCitasPendientes {
  return new VencerCitasPendientes({
    citas: new RepositorioCitas(baseDeDatos),
    horario: new RepositorioHorario(baseDeDatos),
  });
}

export function crearDependencias(baseDeDatos: BaseDeDatos, configuracion: Configuracion): DependenciasDeLaApp {
  const horario = new RepositorioHorario(baseDeDatos);
  const bloqueos = new RepositorioBloqueos(baseDeDatos);
  const servicios = new RepositorioServicios(baseDeDatos);
  const citas = new RepositorioCitas(baseDeDatos);
  const clientes = new RepositorioClientes(baseDeDatos);
  const salon = new RepositorioSalon(baseDeDatos);
  const preguntas = new RepositorioPreguntas(baseDeDatos);
  const logo = new RepositorioLogo(baseDeDatos);
  const usuarias = new RepositorioUsuarias(baseDeDatos);
  const tokens = new EmisorDeTokens(configuracion.secretoDeTokens, configuracion.duracionDeSesionMs);

  // Los casos de uso que escriben en varias tablas reciben repositorios
  // atados a una misma transaccion.
  // La clienta y la duena agendan con los mismos repositorios en transaccion.
  const agendarEnTransaccion: EjecutarEnTransaccion = (trabajo) =>
    baseDeDatos.transaccion((consultor) =>
      trabajo({
        horario: new RepositorioHorario(consultor),
        bloqueos: new RepositorioBloqueos(consultor),
        servicios: new RepositorioServicios(consultor),
        clientes: new RepositorioClientes(consultor),
        citas: new RepositorioCitas(consultor),
      }),
    );
  const agendarCita = new AgendarCita(agendarEnTransaccion);
  const guardarHorario = new GuardarHorario((trabajo) =>
    baseDeDatos.transaccion((consultor) => trabajo(new RepositorioHorario(consultor))),
  );

  return {
    clienta: {
      consultarAgenda: new ConsultarAgendaDelDia({ horario, bloqueos, citas }),
      consultarSalon: new ConsultarSalon({ salon, horario, bloqueos, preguntas, logo }),
      horario,
      servicios,
      logo,
      citas,
      agendarCita,
      limites: {
        agendar: new LimitadorPorIp(LIMITES.agendarPorIp),
        agendarPorFecha: new LimitadorPorIp(LIMITES.agendarPorIpYFecha),
        consultarHistorial: new LimitadorPorIp(LIMITES.consultarHistorialPorIp),
      },
    },
    duena: {
      iniciarSesion: new IniciarSesion({
        usuarias,
        tokens,
        limites: {
          porUsuario: new LimitadorPorIp(LIMITES.loginPorUsuario),
          porIp: new LimitadorPorIp(LIMITES.loginPorIp),
        },
      }),
      verificarSesion: new VerificarSesion(tokens, usuarias),
      cerrarSesion: new CerrarSesion(usuarias),
      cambiarEstadoDeCita: new CambiarEstadoDeCita(citas),
      agendarCitaManual: new AgendarCitaManual(agendarEnTransaccion),
      citas,
      clientes,
      configuracion: { servicios, horario, salon, guardarHorario, logo },
      bloqueos: { bloqueos, crearBloqueo: new CrearBloqueo({ bloqueos, citas }) },
      preguntas: {
        preguntas,
        crearPregunta: new CrearPregunta(preguntas),
        ordenarPreguntas: new OrdenarPreguntas(preguntas),
      },
    },
    revisarSalud: new RevisarSalud(baseDeDatos),
  };
}
