import { describe, expect, it, vi } from 'vitest';
import {
  AgendarCita,
  type RepositoriosDeAgendamiento,
  type SolicitudDeCita,
} from '../../src/clienta/AgendarCita';
import type { CitaRegistrada, FranjaOcupada, NuevaCita } from '../../src/compartido/citas/repositorioCitas';
import { Cliente } from '../../src/compartido/clientes/repositorioClientes';
import type { Bloqueo } from '../../src/compartido/dominio/bloqueos';
import type { ConfiguracionDelSalon, HorarioDelDia } from '../../src/compartido/dominio/horario';
import { Conflicto, DatosInvalidos, NoEncontrado } from '../../src/compartido/errores';
import { hashDeCodigo } from '../../src/compartido/seguridad/codigosDeConsulta';
import type { Servicio } from '../../src/compartido/servicios/repositorioServicios';

const manicura: Servicio = {
  id: 1,
  nombre: 'Manicura',
  descripcion: null,
  precio: 250,
  duracionMin: 60,
  categoria: 'Uñas',
};

const pedicure: Servicio = {
  id: 2,
  nombre: 'Pedicure',
  descripcion: null,
  precio: 300,
  duracionMin: 75,
  categoria: 'Pies',
};

const cejas: Servicio = {
  id: 3,
  nombre: 'Laminado de cejas',
  descripcion: null,
  precio: 400,
  duracionMin: 45,
  categoria: 'Cejas',
};

const ana = new Cliente(7, 'Ana López', '99990000', null, new Date());

// Lo que la duena configuro en el panel para este escenario.
const configuracionDelSalon: ConfiguracionDelSalon = {
  zonaHoraria: 'America/Tegucigalpa',
  intervaloMin: 30,
  maxCitasPendientes: 2,
  maxServiciosPorCita: 3,
  diasDeAnticipacion: 60, horasParaConfirmar: 24, citasPorConexionAlDia: 5,
};
const nueveASeis: HorarioDelDia = { aperturaMin: 9 * 60, cierreMin: 18 * 60 };

// 14:00 UTC = 08:00 del martes 10 de noviembre en Honduras: todo el dia esta por delante.
const relojTemprano = () => new Date('2026-11-10T14:00:00Z');

const CODIGO = 'ABCDE23456';

const solicitud: SolicitudDeCita = {
  servicioIds: [1],
  fecha: '2026-11-10',
  inicio: '10:00',
  contacto: { nombre: 'Ana López', telefono: '9999-0000', correo: null },
};

function crearEscenario({
  configuracion = configuracionDelSalon as ConfiguracionDelSalon | null,
  horarioDelDia = nueveASeis as HorarioDelDia | null,
  bloqueos = [] as Bloqueo[],
  catalogo = [manicura, pedicure, cejas] as Servicio[],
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

  const caso = new AgendarCita((trabajo) => trabajo(repositorios), {
    reloj: relojTemprano,
    generarCodigo: () => CODIGO,
  });
  return { caso, repositorios };
}

describe('AgendarCita', () => {
  it('agenda con el precio y la duracion del servicio, y crea a la clienta nueva', async () => {
    const { caso, repositorios } = crearEscenario();

    await caso.ejecutar(solicitud);

    expect(repositorios.clientes.crear).toHaveBeenCalledWith(expect.objectContaining({ telefono: '99990000' }));
    expect(repositorios.citas.crear).toHaveBeenCalledWith({
      clienteId: ana.id,
      fecha: '2026-11-10',
      inicioMin: 600,
      duracionMin: 60,
      precio: 250,
      servicios: [{ servicioId: 1, duracionMin: 60, precio: 250 }],
      nombreEscrito: 'Ana López',
      codigoHash: hashDeCodigo(CODIGO),
    });
  });

  it('entrega el codigo de consulta a la clienta pero guarda solo su hash', async () => {
    const { caso, repositorios } = crearEscenario();

    const { codigoDeConsulta } = await caso.ejecutar(solicitud);

    expect(codigoDeConsulta).toBe(CODIGO);
    expect(JSON.stringify(repositorios.citas.crear.mock.calls)).not.toContain(CODIGO);
  });

  it('no deja pasar del maximo de citas pendientes que configuro la duena', async () => {
    const { caso, repositorios } = crearEscenario({ citasVigentes: 2 });

    await expect(caso.ejecutar(solicitud)).rejects.toThrow('No pudimos agendar en linea con esos datos');
    expect(repositorios.citas.contarVigentesPorTelefono).toHaveBeenCalledWith('99990000', '2026-11-10');
    expect(repositorios.citas.crear).not.toHaveBeenCalled();
  });

  it('al llegar al maximo no dice cuantas citas tiene ese telefono', async () => {
    const mensajeCon = async (citasVigentes: number) => {
      const { caso } = crearEscenario({ citasVigentes });
      return caso.ejecutar(solicitud).then(String, (error: Error) => error.message);
    };

    expect(await mensajeCon(2)).toBe(await mensajeCon(9));
    expect(await mensajeCon(2)).not.toMatch(/\d|cita\(s\)/);
  });

  it('consulta el horario del dia de la semana de la cita (martes = 2)', async () => {
    const { caso, repositorios } = crearEscenario();

    await caso.ejecutar(solicitud);

    expect(repositorios.horario.horarioDelDia).toHaveBeenCalledWith(2);
  });

  it('reutiliza a la clienta si ya existe con ese telefono', async () => {
    const { caso, repositorios } = crearEscenario({ clientaExistente: ana });

    await caso.ejecutar(solicitud);

    expect(repositorios.clientes.buscarPorTelefono).toHaveBeenCalledWith('99990000');
    expect(repositorios.clientes.crear).not.toHaveBeenCalled();
  });

  it('guarda el nombre que escribieron, sin confundirlo con el de la ficha', async () => {
    const { caso, repositorios } = crearEscenario({ clientaExistente: ana });

    await caso.ejecutar({ ...solicitud, contacto: { ...solicitud.contacto, nombre: 'Otra persona' } });

    expect(repositorios.citas.crear).toHaveBeenCalledWith(expect.objectContaining({ nombreEscrito: 'Otra persona' }));
  });

  it('bloquea el dia antes de revisar la disponibilidad', async () => {
    const { caso, repositorios } = crearEscenario();

    await caso.ejecutar(solicitud);

    const bloqueo = repositorios.citas.bloquearDia.mock.invocationCallOrder[0];
    const revision = repositorios.citas.ocupadasEl.mock.invocationCallOrder[0];
    expect(bloqueo).toBeLessThan(revision);
  });

  it('bloquea el telefono antes de contar sus citas y de buscar su ficha', async () => {
    const { caso, repositorios } = crearEscenario();

    await caso.ejecutar(solicitud);

    const candado = repositorios.citas.bloquearTelefono.mock.invocationCallOrder[0];
    expect(repositorios.citas.bloquearTelefono).toHaveBeenCalledWith('99990000');
    expect(candado).toBeLessThan(repositorios.citas.contarVigentesPorTelefono.mock.invocationCallOrder[0]);
    expect(candado).toBeLessThan(repositorios.clientes.buscarPorTelefono.mock.invocationCallOrder[0]);
  });

  it('rechaza una hora que se cruza con otra cita', async () => {
    const { caso, repositorios } = crearEscenario({ ocupadas: [{ inicioMin: 9 * 60 + 30, duracionMin: 60 }] });

    await expect(caso.ejecutar(solicitud)).rejects.toBeInstanceOf(Conflicto);
    expect(repositorios.citas.crear).not.toHaveBeenCalled();
  });

  it('permite una cita justo cuando termina la anterior', async () => {
    const { caso } = crearEscenario({ ocupadas: [{ inicioMin: 9 * 60, duracionMin: 60 }] });

    await expect(caso.ejecutar(solicitud)).resolves.toBeDefined();
  });

  it('no agenda mientras la duena no configure su horario', async () => {
    const { caso } = crearEscenario({ configuracion: null });

    await expect(caso.ejecutar(solicitud)).rejects.toBeInstanceOf(Conflicto);
  });

  it('rechaza un dia en que el salon no abre', async () => {
    const { caso } = crearEscenario({ horarioDelDia: null });

    await expect(caso.ejecutar(solicitud)).rejects.toThrow('El salon no atiende ese dia.');
  });

  it('rechaza un dia que la duena marco como libre', async () => {
    const vacaciones: Bloqueo = { id: 1, desde: '2026-11-09', hasta: '2026-11-13', inicioMin: null, finMin: null, motivo: 'Vacaciones' };
    const { caso } = crearEscenario({ bloqueos: [vacaciones] });

    await expect(caso.ejecutar(solicitud)).rejects.toThrow('El salon no atiende ese dia.');
  });

  it('rechaza una hora que la duena bloqueo', async () => {
    const tramite: Bloqueo = { id: 2, desde: '2026-11-10', hasta: '2026-11-10', inicioMin: 600, finMin: 660, motivo: null };
    const { caso, repositorios } = crearEscenario({ bloqueos: [tramite] });

    await expect(caso.ejecutar(solicitud)).rejects.toBeInstanceOf(Conflicto);
    expect(repositorios.citas.crear).not.toHaveBeenCalled();
  });

  it('permite agendar fuera de las horas bloqueadas', async () => {
    const almuerzo: Bloqueo = { id: 3, desde: '2026-11-10', hasta: '2026-11-10', inicioMin: 720, finMin: 780, motivo: null };
    const { caso } = crearEscenario({ bloqueos: [almuerzo] });

    await expect(caso.ejecutar(solicitud)).resolves.toBeDefined();
  });

  it('rechaza un servicio que no existe', async () => {
    const { caso } = crearEscenario({ catalogo: [] });

    await expect(caso.ejecutar(solicitud)).rejects.toBeInstanceOf(NoEncontrado);
  });

  it('rechaza una cita que termina despues del cierre', async () => {
    const { caso } = crearEscenario();

    await expect(caso.ejecutar({ ...solicitud, inicio: '17:30' })).rejects.toBeInstanceOf(DatosInvalidos);
  });

  it('rechaza una hora que no coincide con los turnos', async () => {
    const { caso } = crearEscenario();

    await expect(caso.ejecutar({ ...solicitud, inicio: '10:15' })).rejects.toThrow('turnos');
  });

  it('rechaza una hora que ya paso', async () => {
    const { caso, repositorios } = crearEscenario();

    await expect(caso.ejecutar({ ...solicitud, inicio: '07:00' })).rejects.toBeInstanceOf(DatosInvalidos);
    expect(repositorios.servicios.obtenerActivoPorId).not.toHaveBeenCalled();
  });

  it('+504 no estrena un cupo: es la misma clienta', async () => {
    const { caso, repositorios } = crearEscenario();

    await caso.ejecutar({ ...solicitud, contacto: { ...solicitud.contacto, telefono: '+504 9999-0000' } });

    expect(repositorios.citas.contarVigentesPorTelefono).toHaveBeenCalledWith('99990000', '2026-11-10');
  });

  it('acepta hasta 60 dias de anticipacion', async () => {
    const { caso } = crearEscenario();

    await expect(caso.ejecutar({ ...solicitud, fecha: '2027-01-09' })).resolves.toBeDefined();
  });

  it.each(['2027-01-10', '9999-06-01'])('rechaza agendar para el %s: es demasiado lejos', async (fecha) => {
    const { caso, repositorios } = crearEscenario();

    await expect(caso.ejecutar({ ...solicitud, fecha })).rejects.toThrow('60 dias');
    expect(repositorios.citas.crear).not.toHaveBeenCalled();
  });

  it('usa la anticipacion que puso la duena, no una fija', async () => {
    const { caso } = crearEscenario({ configuracion: { ...configuracionDelSalon, diasDeAnticipacion: 3 } });

    await expect(caso.ejecutar({ ...solicitud, fecha: '2026-11-13' })).resolves.toBeDefined();
    await expect(caso.ejecutar({ ...solicitud, fecha: '2026-11-14' })).rejects.toThrow('3 dias');
  });

  it('rechaza un telefono demasiado corto', async () => {
    const { caso } = crearEscenario();
    const conTelefonoCorto = { ...solicitud, contacto: { ...solicitud.contacto, telefono: '123' } };

    await expect(caso.ejecutar(conTelefonoCorto)).rejects.toBeInstanceOf(DatosInvalidos);
  });
});

describe('AgendarCita con varios servicios', () => {
  const conServicios = (servicioIds: number[], cambios: Partial<SolicitudDeCita> = {}) => ({ ...solicitud, servicioIds, ...cambios });

  it('los agenda seguidos en una sola cita: suma la duracion y el precio, en el orden elegido', async () => {
    const { caso, repositorios } = crearEscenario();

    await caso.ejecutar(conServicios([2, 1]));

    expect(repositorios.citas.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        inicioMin: 600,
        duracionMin: 135,
        precio: 550,
        servicios: [
          { servicioId: 2, duracionMin: 75, precio: 300 },
          { servicioId: 1, duracionMin: 60, precio: 250 },
        ],
      }),
    );
  });

  it('la suma tiene que caber antes del cierre', async () => {
    // 17:00 + 2 h 15 min termina a las 19:15; el salon cierra a las 18:00.
    const { caso, repositorios } = crearEscenario();

    await expect(caso.ejecutar(conServicios([1, 2], { inicio: '17:00' }))).rejects.toThrow('fuera del horario');
    expect(repositorios.citas.crear).not.toHaveBeenCalled();
  });

  it('no se cruza con otra cita en ningun momento de la suma', async () => {
    // 10:00 a 12:15 choca con la cita de las 12:00, aunque cada servicio solo no lo haria.
    const { caso } = crearEscenario({ ocupadas: [{ inicioMin: 12 * 60, duracionMin: 30 }] });

    await expect(caso.ejecutar(conServicios([1, 2]))).rejects.toBeInstanceOf(Conflicto);
  });

  it('no deja juntar mas servicios de los que permite la duena', async () => {
    const { caso, repositorios } = crearEscenario({ configuracion: { ...configuracionDelSalon, maxServiciosPorCita: 2 } });

    await expect(caso.ejecutar(conServicios([1, 2, 3]))).rejects.toThrow('hasta 2 servicios por cita');
    expect(repositorios.citas.crear).not.toHaveBeenCalled();
  });

  it('llegar justo al maximo si se puede', async () => {
    const { caso, repositorios } = crearEscenario({ configuracion: { ...configuracionDelSalon, maxServiciosPorCita: 2 } });

    await caso.ejecutar(conServicios([1, 2]));

    expect(repositorios.citas.crear).toHaveBeenCalled();
  });

  it('con un maximo de 1 lo dice en singular', async () => {
    const { caso } = crearEscenario({ configuracion: { ...configuracionDelSalon, maxServiciosPorCita: 1 } });

    await expect(caso.ejecutar(conServicios([1, 2]))).rejects.toThrow('Solo se puede elegir un servicio por cita.');
  });

  it('si uno de los servicios ya no existe, no agenda ninguno', async () => {
    const { caso, repositorios } = crearEscenario();

    await expect(caso.ejecutar(conServicios([1, 99]))).rejects.toBeInstanceOf(NoEncontrado);
    expect(repositorios.citas.crear).not.toHaveBeenCalled();
  });
});
