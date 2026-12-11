// Caso de uso: lo que la pagina publica necesita saber del salon al abrirse.
// "Hoy" lo dice el servidor con la zona de la duena, no el reloj del celular.

import { fechasCerradas, type Bloqueo } from '../compartido/dominio/bloqueos';
import { minutosAHora } from '../compartido/dominio/citas';
import { sumarDias } from '../compartido/dominio/fechas';
import { momentoEn, type HorarioDeUnDia, type HorarioSemanal } from '../compartido/dominio/horario';
import type { InformacionDelSalon } from '../compartido/dominio/informacionDelSalon';
import type { PreguntaFrecuente } from '../compartido/dominio/preguntasFrecuentes';

// Un dia en que el salon abre, con sus horas. Es informacion publica: la
// misma que la duena pondria en la puerta del local.
export interface DiaDeAtencionPublico {
  diaSemana: number; // 1 = lunes ... 7 = domingo
  apertura: string; // HH:MM
  cierre: string; // HH:MM
}

export interface SalonPublico {
  informacion: InformacionDelSalon | null;
  // null = no recibe reservas (sin configurar o sin ningun dia abierto).
  // `hoy` y `ahora` son la fecha y la hora del salon, no las del celular.
  // `diasLibres`: fechas del plazo que la duena cerro completas (sin motivo).
  reservas: {
    hoy: string;
    ahora: string;
    ultimaFecha: string;
    horasParaConfirmar: number;
    diasLibres: string[];
    // La que eligio la duena (IANA, como "America/Tegucigalpa"). La pagina la
    // usa para agendar la cita en el calendario de la clienta a la hora real.
    zonaHoraria: string;
    // Cuantos servicios se pueden juntar en una cita (lo decide la duena).
    maxServiciosPorCita: number;
  } | null;
  // Solo los dias que abre, de lunes a domingo. Vacio = sin horario.
  diasDeAtencion: DiaDeAtencionPublico[];
  // En el orden de la duena. Vacio = la seccion no se muestra.
  preguntas: PreguntaFrecuente[];
  // Cuando cambio el logo (la imagen se pide aparte, a GET /salon/logo?v=...).
  // null = no hay logo.
  versionDelLogo: string | null;
}

export interface FuentesDelSalon {
  salon: { obtener(): Promise<InformacionDelSalon | null> };
  horario: { obtenerSemanal(): Promise<HorarioSemanal | null> };
  bloqueos: { entre(desde: string, hasta: string): Promise<Bloqueo[]> };
  preguntas: { listar(): Promise<PreguntaFrecuente[]> };
  logo: { version(): Promise<string | null> };
}

export class ConsultarSalon {
  private readonly fuentes: FuentesDelSalon;
  private readonly reloj: () => Date;

  constructor(fuentes: FuentesDelSalon, reloj: () => Date = () => new Date()) {
    this.fuentes = fuentes;
    this.reloj = reloj;
  }

  async ejecutar(): Promise<SalonPublico> {
    const { salon, horario, preguntas, logo } = this.fuentes;
    const [informacion, semanal, preguntasFrecuentes, versionDelLogo] = await Promise.all([
      salon.obtener(),
      horario.obtenerSemanal(),
      preguntas.listar(),
      logo.version(),
    ]);
    const publico = { informacion, preguntas: preguntasFrecuentes, versionDelLogo };
    if (!semanal || semanal.dias.length === 0) return { ...publico, reservas: null, diasDeAtencion: [] };

    const { zonaHoraria, diasDeAnticipacion, horasParaConfirmar, maxServiciosPorCita } = semanal.configuracion;
    const { fecha: hoy, minuto } = momentoEn(zonaHoraria, this.reloj());
    const ultimaFecha = sumarDias(hoy, diasDeAnticipacion);
    const bloqueos = await this.fuentes.bloqueos.entre(hoy, ultimaFecha);
    return {
      ...publico,
      reservas: {
        hoy,
        ahora: minutosAHora(minuto),
        ultimaFecha,
        horasParaConfirmar,
        diasLibres: fechasCerradas(bloqueos, hoy, ultimaFecha),
        zonaHoraria,
        maxServiciosPorCita,
      },
      diasDeAtencion: aDiasPublicos(semanal.dias),
    };
  }
}

function aDiasPublicos(dias: readonly HorarioDeUnDia[]): DiaDeAtencionPublico[] {
  return [...dias]
    .sort((a, b) => a.diaSemana - b.diaSemana)
    .map(({ diaSemana, aperturaMin, cierreMin }) => ({
      diaSemana,
      apertura: minutosAHora(aperturaMin),
      cierre: minutosAHora(cierreMin),
    }));
}
