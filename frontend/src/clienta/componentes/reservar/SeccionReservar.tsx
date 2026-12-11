// Seccion "Reservar": la clienta arma su cita un paso a la vez (servicio, dia,
// hora y datos) con la tarjeta "Tu cita" al lado, y la confirma. El estado
// vive en `useAgendamiento` y `usePasoDeLaReserva`; las reglas, en
// `SolicitudDeCita`, `AvanceDeLaReserva` y el caso de uso `AgendarCita`. Esta
// seccion solo conecta cada paso con su parte y, al terminar, muestra el
// comprobante.

import { useEffect, useRef, type FormEvent } from 'react'
import { ListaDeErrores } from '../../../compartido/componentes/ListaDeErrores.tsx'
import type { CatalogoServicios } from '../../../compartido/dominio/CatalogoServicios.ts'
import {
  AvanceDeLaReserva,
  PASOS_DE_LA_RESERVA,
  type PasoDeLaReserva,
} from '../../features/agendamiento/AvanceDeLaReserva.ts'
import type { PedidoDeServicio } from '../../features/agendamiento/PedidoDeServicio.ts'
import type { PlazoDeReserva } from '../../features/agendamiento/PlazoDeReserva.ts'
import type { HorarioDeAtencion } from '../../features/salon/HorarioDeAtencion.ts'
import type { Salon } from '../../features/salon/Salon.ts'
import { useAgendaDelDia } from '../../hooks/useAgendaDelDia.ts'
import type { CatalogoEnPantalla } from '../../hooks/useCatalogoServicios.ts'
import { useAgendamiento } from '../../hooks/useAgendamiento.ts'
import { usePasoDeLaReserva } from '../../hooks/usePasoDeLaReserva.ts'
import type { SalonEnPantalla } from '../../hooks/useSalon.ts'
import { AvisoConReintento } from '../AvisoConReintento.tsx'
import { ContactoDelSalon } from '../ContactoDelSalon.tsx'
import { SECCIONES } from '../secciones.ts'
import { TablaDeHorario } from '../TablaDeHorario.tsx'
import { BarraDePasos } from './BarraDePasos.tsx'
import { CamposDeContacto } from './CamposDeContacto.tsx'
import { ComprobanteDeCita } from './ComprobanteDeCita.tsx'
import { SelectorDeFechaDeCita } from './SelectorDeFechaDeCita.tsx'
import { SelectorDeHora } from './SelectorDeHora.tsx'
import { SelectorDeServicio } from './SelectorDeServicio.tsx'
import { TarjetaTuCita } from './TarjetaTuCita.tsx'

interface Props {
  catalogoEnPantalla: CatalogoEnPantalla
  salonEnPantalla: SalonEnPantalla
  servicioPedido: PedidoDeServicio | null // el que la clienta eligio en "Servicios"
}

export function SeccionReservar({ catalogoEnPantalla, salonEnPantalla, servicioPedido }: Props) {
  return (
    <section id={SECCIONES.reservar} className="seccion seccion--suave" aria-labelledby="titulo-reservar">
      <div className="contenedor">
        <h2 id="titulo-reservar" className="seccion__titulo">
          Reserva tu cita
        </h2>
        <p className="seccion__introduccion">
          Elige el servicio y el dia. Solo te mostraremos las horas que de verdad estan libres.
        </p>

        <ContenidoDeReservar
          catalogoEnPantalla={catalogoEnPantalla}
          salonEnPantalla={salonEnPantalla}
          servicioPedido={servicioPedido}
        />
      </div>
    </section>
  )
}

// Cada motivo para no poder reservar tiene su mensaje: un fallo no es lo
// mismo que un salon cerrado ni que un catalogo vacio.
function ContenidoDeReservar({ catalogoEnPantalla, salonEnPantalla, servicioPedido }: Props) {
  const { catalogo } = catalogoEnPantalla
  const { salon } = salonEnPantalla

  function reintentar(): void {
    if (catalogoEnPantalla.error) catalogoEnPantalla.recargar()
    if (salonEnPantalla.error) salonEnPantalla.recargar()
  }

  if (catalogoEnPantalla.cargando || salonEnPantalla.cargando) {
    return <p className="seccion__aviso" role="status">Cargando reservas...</p>
  }

  const error = salonEnPantalla.error ?? catalogoEnPantalla.error
  if (error || !salon) {
    return <AvisoConReintento mensaje={error ?? 'No pudimos cargar las reservas.'} alReintentar={reintentar} />
  }

  if (!salon.plazo) {
    return (
      <div className="aviso">
        <p>El salon no esta recibiendo reservas en linea por ahora.</p>
        <ContactoDelSalon telefono={salon.telefono} />
      </div>
    )
  }

  if (catalogo.estaVacio()) {
    return <p className="seccion__aviso">Por ahora no hay servicios disponibles para agendar.</p>
  }

  return (
    <FormularioDeCita
      catalogo={catalogo}
      plazo={salon.plazo}
      horario={salon.horario}
      telefono={salon.telefono}
      salon={salon}
      servicioPedido={servicioPedido}
    />
  )
}

interface PropsDelFormulario {
  catalogo: CatalogoServicios
  plazo: PlazoDeReserva
  horario: HorarioDeAtencion
  telefono: string | null
  salon: Salon // para guardar la cita en el calendario de la clienta
  servicioPedido: PedidoDeServicio | null
}

function FormularioDeCita({ catalogo, plazo, horario, telefono, salon, servicioPedido }: PropsDelFormulario) {
  const agendamiento = useAgendamiento(plazo, undefined, servicioPedido)
  const { solicitud, citaConfirmada, enviando, errores } = agendamiento
  // Vive aqui, y no en el paso de la hora, para poder refrescarla si falla el envio.
  const disponibilidad = useAgendaDelDia(plazo.permite(solicitud.fecha) ? solicitud.fecha : '', solicitud.duracionMin())
  const avance = new AvanceDeLaReserva(solicitud, plazo)
  const pasos = usePasoDeLaReserva(avance)
  const { paso } = pasos
  const datosDelPaso = PASOS_DE_LA_RESERVA.find(({ id }) => id === paso) ?? PASOS_DE_LA_RESERVA[0]
  const tituloDelPaso = useFocoAlCambiarDePaso(paso)

  function agendarOtra(): void {
    agendamiento.reiniciar()
    pasos.reiniciar()
    disponibilidad.recargar()
  }

  if (citaConfirmada) {
    return (
      <ComprobanteDeCita
        citaAgendada={citaConfirmada}
        salon={salon}
        horasParaConfirmar={plazo.horasParaConfirmar}
        alAgendarOtra={agendarOtra}
      />
    )
  }

  // `noValidate`: las reglas son las del dominio, con mensajes en espanol y
  // las mismas que revisa el backend, no las del navegador. El unico boton
  // que envia es "Confirmar mi cita", en el ultimo paso.
  function alEnviar(evento: FormEvent<HTMLFormElement>): void {
    evento.preventDefault()
    void agendamiento.enviar().then((horasDesactualizadas) => {
      if (horasDesactualizadas) disponibilidad.recargar()
    })
  }

  return (
    <form className="reserva" noValidate onSubmit={alEnviar}>
      <BarraDePasos actual={paso} puedeIrA={(destino) => avance.puedeIrA(destino)} onIr={pasos.ir} />

      <div className="reserva__cuerpo">
        <section className="reserva__paso" aria-labelledby="titulo-del-paso">
          <h3 id="titulo-del-paso" ref={tituloDelPaso} tabIndex={-1} className="reserva__titulo-del-paso">
            {datosDelPaso.encabezado}
          </h3>

          {paso === 'servicio' && (
            <SelectorDeServicio
              catalogo={catalogo}
              elegidos={solicitud.servicios}
              maximo={plazo.maxServiciosPorCita}
              alAlternar={agendamiento.alternarServicio}
            />
          )}
          {paso === 'dia' && (
            <SelectorDeFechaDeCita
              fecha={solicitud.fecha}
              plazo={plazo}
              horario={horario}
              alElegir={agendamiento.elegirFecha}
            />
          )}
          {paso === 'hora' && (
            <SelectorDeHora
              hayServicios={solicitud.servicios.length > 0}
              fecha={solicitud.fecha}
              plazo={plazo}
              disponibilidad={disponibilidad}
              horaElegida={solicitud.hora}
              alElegir={agendamiento.elegirHora}
            />
          )}
          {paso === 'datos' && (
            <CamposDeContacto contacto={solicitud.contacto} alCambiar={agendamiento.cambiarContacto} />
          )}
        </section>

        <aside className="reserva__lateral" aria-label="Resumen de tu cita">
          <TarjetaTuCita
            solicitud={solicitud}
            textoParaContinuar={datosDelPaso.continuar}
            puedeContinuar={avance.estaCompleto(paso)}
            enviando={enviando}
            alContinuar={pasos.continuar}
          />
          <ListaDeErrores errores={errores} />
          {errores.length > 0 && <ContactoDelSalon telefono={telefono} />}
          <TablaDeHorario horario={horario} hoy={plazo.primeraFecha} />
        </aside>
      </div>
    </form>
  )
}

// Al cambiar de paso, el foco va al titulo del nuevo: el lector de pantalla
// lo anuncia y, en el celular, la pantalla sube al principio del paso. No lo
// hace al abrir la pagina.
function useFocoAlCambiarDePaso(paso: PasoDeLaReserva) {
  const titulo = useRef<HTMLHeadingElement>(null)
  const pasoAnterior = useRef(paso)

  useEffect(() => {
    if (pasoAnterior.current === paso) return
    pasoAnterior.current = paso
    const elemento = titulo.current
    if (!elemento) return
    elemento.focus({ preventScroll: true })
    // Si el titulo quedo tapado por el encabezado fijo o fuera de la
    // pantalla, sube hasta el (scroll-padding-top deja lugar al encabezado).
    const debajoDelEncabezado = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
    const { top } = elemento.getBoundingClientRect()
    if (top < debajoDelEncabezado || top > window.innerHeight) elemento.scrollIntoView({ block: 'start' })
  }, [paso])

  return titulo
}
