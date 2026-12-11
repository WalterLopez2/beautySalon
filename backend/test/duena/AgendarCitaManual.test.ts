// Pruebas unitarias del caso de uso: la duena agenda a mano la cita de una
// clienta que llamo por telefono.
//
// Reglas que eligio la duena: la cita nace confirmada, puede ir a cualquier
// minuto (no solo en los turnos) y sin el limite de anticipacion ni el maximo
// de citas por telefono. Lo que NUNCA se permite: cruzarse con otra cita o
// con una hora bloqueada, el pasado, un dia cerrado o salirse del horario.
//
// Dobles de prueba: los repositorios son stubs con spies (vi.fn): devuelven
// el escenario y registran que se guardo.

import { describe, expect, it, vi } from 'vitest';
import type { RepositoriosDeAgendamiento } from '../../src/compartido/citas/agendamiento';
import type { CitaRegistrada, FranjaOcupada, NuevaCita } from '../../src/compartido/citas/repositorioCitas';
import { Cliente } from '../../src/compartido/clientes/repositorioClientes';
import type { Bloqueo } from '../../src/compartido/dominio/bloqueos';
import type { ConfiguracionDelSalon, HorarioDelDia } from '../../src/compartido/dominio/horario';
import { Conflicto, DatosInvalidos, NoEncontrado } from '../../src/compartido/errores';
import { hashDeCodigo } from '../../src/compartido/seguridad/codigosDeConsulta';
import type { Servicio } from '../../src/compartido/servicios/repositorioServicios';
import { AgendarCitaManual, type SolicitudDeCitaManual } from '../../src/duena/citas/AgendarCitaManual';

const manicura: Servicio = {
  id: 1,
  nombre: 'Manicura',
  descripcion: null,
  precio: 250,
  duracionMin: 60,
  categoria: 'Unas',
};

const pedicure: Servicio = {
  id: 2,
  nombre: 'Pedicure',
  descripcion: null,
  precio: 300,
  duracionMin: 75,
  categoria: 'Pies',
};

const ana = new Cliente(7, 'Ana Lopez', '99990000', null, new Date());

// Turnos cada 30 minutos, hasta 60 dias de anticipacion y 2 citas por telefono.
const configuracionDelSalon: ConfiguracionDelSalon = {
  zonaHoraria: 'America/Tegucigalpa',
  intervaloMin: 30,
  maxCitasPendientes: 2,
  maxServiciosPorCita: 3,
  diasDeAnticipacion: 60,
  horasParaConfirmar: 24,
  citasPorConexionAlDia: 5,
};
const nueveASeis: HorarioDelDia = { aperturaMin: 9 * 60, cierreMin: 18 * 60 };

// 14:00 UTC = 08:00 del martes 10 de noviembre en Honduras.
const relojTemprano = () => new Date('2026-11-10T14:00:00Z');

const CODIGO = 'ABCDE23456';

const solicitud: SolicitudDeCitaManual = {
  servicioIds: [1],
  fecha: '2026-11-10',
  inicio: '10:00',
  contacto: { nombre: 'Ana Lopez', telefono: '9999-0000', correo: null },
};

function crearEscenario({
  configuracion = configuracionDelSalon,
  horarioDelDia = nueveASeis as HorarioDelDia | null,
  bloqueos = [] as Bloqueo[],
  catalogo = [manicura, pedicure] as Servicio[],
  ocupadas = [] as FranjaOcupada[],
  clientaExistente = null as Cliente | null,
  citasVigentes = 0,
} = {}) {
  const repositorios = {
    horario: {
      obtenerConfiguracion: vi.fn(async () => configuracion),
      horarioDelDia: vi.fn(async () => horarioDelDia),
    },
    bloqueos: { delDia: vi.fn(async () => bloqueos) },
    servicios: { obtenerActivoPorId: vi.fn(async (id: number) => catalogo.find((servicio) => servicio.id === id) ?? null) },
    clientes: {
      buscarPorTelefono: vi.fn(async () => clientaExistente),
      crear: vi.fn(async () => ana),
    },
    citas: {
      bloquearDia: vi.fn(async () => {}),
      bloquearTelefono: vi.fn(async () => {}),
      ocupadasEl: vi.fn(async () => ocupadas),
      crear: vi.fn(async (nueva: NuevaCita) => ({ id: 99, ...nueva }) as unknown as CitaRegistrada),
      contarVigentesPorTelefono: vi.fn(async () => citasVigentes),
    },
  } satisfies RepositoriosDeAgendamiento;

  const caso = new AgendarCitaManual((trabajo) => trabajo(repositorios), {
    reloj: relojTemprano,
    generarCodigo: () => CODIGO,
  });
  return { caso, repositorios };
}

describe('AgendarCitaManual', () => {
  describe('lo que la duena puede hacer', () => {
    it('agenda la cita ya confirmada, con el precio y la duracion del servicio', async () => {
      // Arrange
      const { caso, repositorios } = crearEscenario();

      // Act
      await caso.ejecutar(solicitud);

      // Assert
      expect(repositorios.clientes.crear).toHaveBeenCalledWith(expect.objectContaining({ telefono: '99990000' }));
      expect(repositorios.citas.crear).toHaveBeenCalledWith({
        clienteId: ana.id,
        fecha: '2026-11-10',
        inicioMin: 600,
        duracionMin: 60,
        precio: 250,
        servicios: [{ servicioId: 1, duracionMin: 60, precio: 250 }],
        nombreEscrito: 'Ana Lopez',
        codigoHash: hashDeCodigo(CODIGO),
        estado: 'confirmada',
      });
    });

    it('le entrega el codigo a la duena para que se lo pase a la clienta, y guarda solo su hash', async () => {
      const { caso, repositorios } = crearEscenario();

      const { codigoDeConsulta } = await caso.ejecutar(solicitud);

      expect(codigoDeConsulta).toBe(CODIGO);
      expect(JSON.stringify(repositorios.citas.crear.mock.calls)).not.toContain(CODIGO);
    });

    it('puede agendar a cualquier minuto, aunque no sea un turno', async () => {
      const { caso, repositorios } = crearEscenario();

      await caso.ejecutar({ ...solicitud, inicio: '10:15' });

      expect(repositorios.citas.crear).toHaveBeenCalledWith(expect.objectContaining({ inicioMin: 615 }));
    });

    it('no tiene el limite de dias de anticipacion de la pagina', async () => {
      // La pagina acepta hasta 60 dias; esto es casi un anio despues.
      const { caso } = crearEscenario();

      await expect(caso.ejecutar({ ...solicitud, fecha: '2027-11-02' })).resolves.toBeDefined();
    });

    it('puede juntar varios servicios seguidos en una cita', async () => {
      const { caso, repositorios } = crearEscenario();

      await caso.ejecutar({ ...solicitud, servicioIds: [1, 2] });

      expect(repositorios.citas.crear).toHaveBeenCalledWith(
        expect.objectContaining({
          duracionMin: 135,
          precio: 550,
          servicios: [
            { servicioId: 1, duracionMin: 60, precio: 250 },
            { servicioId: 2, duracionMin: 75, precio: 300 },
          ],
        }),
      );
    });

    it('no tiene el maximo de servicios por cita de la pagina', async () => {
      const { caso, repositorios } = crearEscenario({ configuracion: { ...configuracionDelSalon, maxServiciosPorCita: 1 } });

      await caso.ejecutar({ ...solicitud, servicioIds: [1, 2] });

      expect(repositorios.citas.crear).toHaveBeenCalled();
    });

    it('no tiene el maximo de citas por telefono de la pagina', async () => {
      const { caso, repositorios } = crearEscenario({ citasVigentes: 9 });

      await expect(caso.ejecutar(solicitud)).resolves.toBeDefined();
      expect(repositorios.citas.contarVigentesPorTelefono).not.toHaveBeenCalled();
    });

    it('reutiliza a la clienta si ya existe y guarda el nombre que escribio la duena', async () => {
      const { caso, repositorios } = crearEscenario({ clientaExistente: ana });

      await caso.ejecutar({ ...solicitud, contacto: { ...solicitud.contacto, nombre: 'Ana (la hermana)' } });

      expect(repositorios.clientes.crear).not.toHaveBeenCalled();
      expect(repositorios.citas.crear).toHaveBeenCalledWith(
        expect.objectContaining({ clienteId: ana.id, nombreEscrito: 'Ana (la hermana)' }),
      );
    });
  });

  describe('lo que nunca se permite', () => {
    it('cruzarse con otra cita', async () => {
      const { caso, repositorios } = crearEscenario({ ocupadas: [{ inicioMin: 9 * 60 + 30, duracionMin: 60 }] });

      await expect(caso.ejecutar(solicitud)).rejects.toBeInstanceOf(Conflicto);
      expect(repositorios.citas.crear).not.toHaveBeenCalled();
    });

    it('una hora que la duena bloqueo', async () => {
      const tramite: Bloqueo = { id: 2, desde: '2026-11-10', hasta: '2026-11-10', inicioMin: 600, finMin: 660, motivo: null };
      const { caso, repositorios } = crearEscenario({ bloqueos: [tramite] });

      await expect(caso.ejecutar(solicitud)).rejects.toBeInstanceOf(Conflicto);
      expect(repositorios.citas.crear).not.toHaveBeenCalled();
    });

    it('un dia en que el salon no abre', async () => {
      const { caso } = crearEscenario({ horarioDelDia: null });

      await expect(caso.ejecutar(solicitud)).rejects.toThrow('El salon no atiende ese dia.');
    });

    it('un dia que la duena marco como libre', async () => {
      const vacaciones: Bloqueo = { id: 1, desde: '2026-11-09', hasta: '2026-11-13', inicioMin: null, finMin: null, motivo: null };
      const { caso } = crearEscenario({ bloqueos: [vacaciones] });

      await expect(caso.ejecutar(solicitud)).rejects.toThrow('El salon no atiende ese dia.');
    });

    it('varios servicios cuya suma termina despues del cierre', async () => {
      const { caso, repositorios } = crearEscenario();

      await expect(caso.ejecutar({ ...solicitud, servicioIds: [1, 2], inicio: '17:00' })).rejects.toThrow('fuera del horario');
      expect(repositorios.citas.crear).not.toHaveBeenCalled();
    });

    it('una cita que termina despues del cierre', async () => {
      const { caso } = crearEscenario();

      await expect(caso.ejecutar({ ...solicitud, inicio: '17:15' })).rejects.toThrow('fuera del horario');
    });

    it('una hora que ya paso', async () => {
      const { caso, repositorios } = crearEscenario();

      // Ayer a las 10:00: dentro del horario, solo se rechaza por haber pasado.
      await expect(caso.ejecutar({ ...solicitud, fecha: '2026-11-09' })).rejects.toThrow('ya pasaron');
      expect(repositorios.citas.crear).not.toHaveBeenCalled();
    });

    it('un servicio que no existe o ya no esta activo', async () => {
      const { caso } = crearEscenario({ catalogo: [] });

      await expect(caso.ejecutar(solicitud)).rejects.toBeInstanceOf(NoEncontrado);
    });

    it('un telefono que no es valido', async () => {
      const { caso, repositorios } = crearEscenario();

      await expect(
        caso.ejecutar({ ...solicitud, contacto: { ...solicitud.contacto, telefono: '123' } }),
      ).rejects.toBeInstanceOf(DatosInvalidos);
      expect(repositorios.citas.crear).not.toHaveBeenCalled();
    });
  });

  describe('dos pedidos al mismo tiempo', () => {
    it('bloquea el dia antes de revisar que la hora este libre', async () => {
      const { caso, repositorios } = crearEscenario();

      await caso.ejecutar(solicitud);

      expect(repositorios.citas.bloquearDia.mock.invocationCallOrder[0]).toBeLessThan(
        repositorios.citas.ocupadasEl.mock.invocationCallOrder[0],
      );
    });

    it('bloquea el telefono antes de buscar la ficha: dos fichas con el mismo telefono no pueden nacer', async () => {
      const { caso, repositorios } = crearEscenario();

      await caso.ejecutar(solicitud);

      expect(repositorios.citas.bloquearTelefono).toHaveBeenCalledWith('99990000');
      expect(repositorios.citas.bloquearTelefono.mock.invocationCallOrder[0]).toBeLessThan(
        repositorios.clientes.buscarPorTelefono.mock.invocationCallOrder[0],
      );
    });
  });
});
