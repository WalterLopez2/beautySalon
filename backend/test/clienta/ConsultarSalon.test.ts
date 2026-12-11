import { describe, expect, it, vi } from 'vitest';
import { ConsultarSalon } from '../../src/clienta/ConsultarSalon';
import type { Bloqueo } from '../../src/compartido/dominio/bloqueos';
import type { ConfiguracionDelSalon, HorarioDeUnDia } from '../../src/compartido/dominio/horario';
import type { PreguntaFrecuente } from '../../src/compartido/dominio/preguntasFrecuentes';

const configuracion: ConfiguracionDelSalon = {
  zonaHoraria: 'America/Tegucigalpa',
  intervaloMin: 30,
  maxCitasPendientes: 2, maxServiciosPorCita: 3,
  diasDeAnticipacion: 10,
  horasParaConfirmar: 8,
  citasPorConexionAlDia: 4,
};
const lunes: HorarioDeUnDia = { diaSemana: 1, aperturaMin: 540, cierreMin: 1080 };
// 04:30 UTC del 23 = 22:30 del 22 en Honduras. El plazo va del 22-11 al 02-12.
const reloj = () => new Date('2026-11-23T04:30:00Z');
const VERSION_DEL_LOGO = '2026-11-29T21:00:00.000Z';
const preguntasDelSalon: PreguntaFrecuente[] = [
  { id: 2, pregunta: 'Atienden sin cita?', respuesta: 'Si, si hay espacio.' },
  { id: 1, pregunta: 'Aceptan tarjeta?', respuesta: 'Si, todas.' },
];

// Doble de prueba del repositorio de bloqueos: stub (devuelve los bloqueos
// fijos que le damos) y spy a la vez (vi.fn registra con que rango se llamo).
function repositorioDeBloqueos(bloqueos: Bloqueo[] = []) {
  return { entre: vi.fn(async (_desde: string, _hasta: string) => bloqueos) };
}

function consultar(
  semanal: { configuracion: ConfiguracionDelSalon; dias: HorarioDeUnDia[] } | null,
  bloqueos = repositorioDeBloqueos(),
) {
  const caso = new ConsultarSalon(
    {
      salon: { obtener: async () => null },
      horario: { obtenerSemanal: async () => semanal },
      bloqueos,
      preguntas: { listar: async () => preguntasDelSalon },
      logo: { version: async () => VERSION_DEL_LOGO },
    },
    reloj,
  );
  return caso.ejecutar();
}

function bloqueo(desde: string, hasta: string, horas: [number, number] | null = null): Bloqueo {
  const [inicioMin, finMin] = horas ?? [null, null];
  return { id: 1, desde, hasta, inicioMin, finMin, motivo: 'Cita con el doctor' };
}

describe('ConsultarSalon', () => {
  it('"hoy" y "ahora" son los del salon y el plazo es el de la duena', async () => {
    expect((await consultar({ configuracion, dias: [lunes] })).reservas).toEqual({
      hoy: '2026-11-22',
      ahora: '22:30',
      ultimaFecha: '2026-12-02',
      horasParaConfirmar: 8,
      diasLibres: [],
      zonaHoraria: 'America/Tegucigalpa',
      maxServiciosPorCita: 3,
    });
  });

  // La pagina no deja marcar mas servicios de los que permite la duena (el
  // servidor lo revisa igual al agendar).
  it('publica cuantos servicios se pueden juntar en una cita', async () => {
    const conUno = { ...configuracion, maxServiciosPorCita: 1 };
    expect((await consultar({ configuracion: conUno, dias: [lunes] })).reservas?.maxServiciosPorCita).toBe(1);
  });

  // La clienta agenda la cita en su propio calendario (Google, iPhone): con la
  // zona del salon, la cita sale a la hora correcta aunque su celular este en
  // otra zona.
  it('publica la zona horaria del salon', async () => {
    expect((await consultar({ configuracion, dias: [lunes] })).reservas?.zonaHoraria).toBe('America/Tegucigalpa');
  });

  it('sin configurar no recibe reservas ni muestra horario', async () => {
    const salon = await consultar(null);
    expect(salon.reservas).toBeNull();
    expect(salon.diasDeAtencion).toEqual([]);
  });

  it('entrega las preguntas frecuentes en el orden de la duena', async () => {
    expect((await consultar({ configuracion, dias: [lunes] })).preguntas).toEqual(preguntasDelSalon);
  });

  it('las preguntas salen aunque el salon todavia no tenga horario', async () => {
    expect((await consultar(null)).preguntas).toEqual(preguntasDelSalon);
  });

  // Solo la version (cuando cambio): la imagen se pide aparte, a GET /salon/logo.
  it('dice que version del logo hay, con o sin horario', async () => {
    expect((await consultar({ configuracion, dias: [lunes] })).versionDelLogo).toBe(VERSION_DEL_LOGO);
    expect((await consultar(null)).versionDelLogo).toBe(VERSION_DEL_LOGO);
  });

  it('sin ningun dia abierto no recibe reservas', async () => {
    expect((await consultar({ configuracion, dias: [] })).reservas).toBeNull();
  });

  it('muestra los dias que abre, de lunes a domingo, con sus horas', async () => {
    const sabado: HorarioDeUnDia = { diaSemana: 6, aperturaMin: 480, cierreMin: 780 };
    expect((await consultar({ configuracion, dias: [sabado, lunes] })).diasDeAtencion).toEqual([
      { diaSemana: 1, apertura: '09:00', cierre: '18:00' },
      { diaSemana: 6, apertura: '08:00', cierre: '13:00' },
    ]);
  });

  describe('dias libres', () => {
    it('busca los bloqueos solo dentro del plazo de reserva', async () => {
      // Arrange
      const bloqueos = repositorioDeBloqueos();

      // Act
      await consultar({ configuracion, dias: [lunes] }, bloqueos);

      // Assert: el spy dice con que rango se consulto.
      expect(bloqueos.entre).toHaveBeenCalledWith('2026-11-22', '2026-12-02');
    });

    it('envia cada fecha cerrada por un bloqueo de dia completo, recortada al plazo', async () => {
      // Arrange: unas vacaciones que empezaron antes de hoy, un feriado y un
      // viaje que pasa del ultimo dia del plazo.
      const bloqueos = repositorioDeBloqueos([
        bloqueo('2026-11-20', '2026-11-23'),
        bloqueo('2026-11-25', '2026-11-25'),
        bloqueo('2026-12-01', '2026-12-05'),
      ]);

      // Act
      const { reservas } = await consultar({ configuracion, dias: [lunes] }, bloqueos);

      // Assert
      expect(reservas?.diasLibres).toEqual(['2026-11-22', '2026-11-23', '2026-11-25', '2026-12-01', '2026-12-02']);
    });

    it('un bloqueo de algunas horas no cierra el dia completo', async () => {
      // Arrange: el almuerzo, de 12:00 a 13:00.
      const bloqueos = repositorioDeBloqueos([bloqueo('2026-11-24', '2026-11-24', [720, 780])]);

      // Act
      const { reservas } = await consultar({ configuracion, dias: [lunes] }, bloqueos);

      // Assert
      expect(reservas?.diasLibres).toEqual([]);
    });

    it('no repite una fecha cubierta por dos bloqueos', async () => {
      // Arrange
      const bloqueos = repositorioDeBloqueos([
        bloqueo('2026-11-24', '2026-11-26'),
        bloqueo('2026-11-26', '2026-11-27'),
      ]);

      // Act
      const { reservas } = await consultar({ configuracion, dias: [lunes] }, bloqueos);

      // Assert
      expect(reservas?.diasLibres).toEqual(['2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27']);
    });

    it('nunca envia el motivo: es privado de la duena', async () => {
      // Arrange
      const bloqueos = repositorioDeBloqueos([bloqueo('2026-11-25', '2026-11-25')]);

      // Act
      const salon = await consultar({ configuracion, dias: [lunes] }, bloqueos);

      // Assert
      expect(JSON.stringify(salon)).not.toContain('Cita con el doctor');
    });
  });
});
