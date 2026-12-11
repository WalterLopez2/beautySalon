// Prueba la API de punta a punta por HTTP, con dobles en lugar de PostgreSQL.
// Los casos de uso de seguridad (sesion, limites) son los reales.

import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { crearApp, type DependenciasDeLaApp } from '../src/app';
import { ConsultarAgendaDelDia } from '../src/clienta/ConsultarAgendaDelDia';
import type { CitaRegistrada } from '../src/compartido/citas/repositorioCitas';
import { Cliente } from '../src/compartido/clientes/repositorioClientes';
import type { Bloqueo } from '../src/compartido/dominio/bloqueos';
import type { LogoDelSalon } from '../src/compartido/dominio/logoDelSalon';
import { Conflicto, NoAutorizado } from '../src/compartido/errores';
import { hashDeCodigo } from '../src/compartido/seguridad/codigosDeConsulta';
import { LimitadorPorIp } from '../src/compartido/seguridad/LimitadorPorIp';
import { EmisorDeTokens } from '../src/duena/autenticacion/tokens';
import { CerrarSesion, VerificarSesion } from '../src/duena/autenticacion/VerificarSesion';
import { CrearBloqueo } from '../src/duena/configuracion/CrearBloqueo';
import { GuardarHorario } from '../src/duena/configuracion/GuardarHorario';

// ----- Datos de prueba -----

const UNA_HORA = 60 * 60 * 1000;
const DOMINGO = 7;
const CODIGO_DE_ANA = 'ABCDE23456';
const TELEFONO_DE_ANA = '99990000';

const SECRETO_DE_PRUEBAS = 'una-clave-secreta-de-pruebas-de-32-caracteres';
const tokens = new EmisorDeTokens(SECRETO_DE_PRUEBAS, UNA_HORA);
let versionDeSesion = 0;
const versiones = {
  versionDeSesion: async () => versionDeSesion,
  revocarSesiones: async () => {
    versionDeSesion++;
  },
};
const tokenNuevo = () => tokens.emitir(1, 'Delmy', versionDeSesion).token;

const cita: CitaRegistrada = {
  id: 5,
  servicioId: 1,
  servicioNombre: 'Manicura',
  servicios: [{ id: 1, nombre: 'Manicura', duracionMin: 60, precio: 250 }],
  fecha: '2026-11-10',
  inicio: '10:00',
  duracionMin: 60,
  estado: 'pendiente',
  precio: 250,
  nombreEscrito: 'Anita',
  clienta: { id: 7, nombre: 'Ana', telefono: TELEFONO_DE_ANA, correo: null },
};

const configuracionDelSalon = { zonaHoraria: 'America/Tegucigalpa', intervaloMin: 30, maxCitasPendientes: 2, maxServiciosPorCita: 3, diasDeAnticipacion: 60, horasParaConfirmar: 24, citasPorConexionAlDia: 5 };
const servicioDelPanel = {
  id: 1,
  nombre: 'Manicura',
  descripcion: null,
  precio: 250,
  duracionMin: 60,
  categoria: 'Uñas',
  activo: true,
};

// Feriado el 11 de noviembre; el 10 de noviembre no atiende de 12:00 a 13:00.
const bloqueosDelSalon: Bloqueo[] = [
  { id: 1, desde: '2026-11-11', hasta: '2026-11-11', inicioMin: null, finMin: null, motivo: 'Feriado' },
  { id: 2, desde: '2026-11-10', hasta: '2026-11-10', inicioMin: 720, finMin: 780, motivo: 'Tramite' },
];
// El logo que "guardo" la duena; las pruebas del logo lo cambian en orden.
const VERSION_DEL_LOGO = '2026-11-29T21:00:00.000Z';
let logoGuardado: LogoDelSalon | null = null;
const FIRMA_PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const preguntaDelSalon = { id: 3, pregunta: 'Aceptan tarjeta?', respuesta: 'Si, todas.' };

const repositorioDeBloqueos = {
  delDia: async (fecha: string) => bloqueosDelSalon.filter((b) => b.desde <= fecha && fecha <= b.hasta),
  entre: async () => bloqueosDelSalon,
  crear: async (datos: Omit<Bloqueo, 'id'>) => ({ id: 3, ...datos }),
  eliminar: async (id: number) => id === 1,
};

// Limites bajos para poder comprobar el 429 sin cientos de peticiones.
const limiteDeAgendar = new LimitadorPorIp({ intentos: 60, ventanaMs: UNA_HORA });
const limiteDeAgendarPorFecha = new LimitadorPorIp({ intentos: 50, ventanaMs: UNA_HORA });
const CUPO_POR_CONEXION = 8; // lo que "configuro la duena" en estas pruebas
const informacionDelSalon = {
  nombre: 'Salon de prueba',
  marca: 'PRUEBA',
  eslogan: null,
  descripcion: null,
  telefono: '99991111',
  esencia: null,
  direccion: null,
  instagram: null,
  facebook: null,
  tiktok: null,
};

const dependencias: DependenciasDeLaApp = {
  clienta: {
    consultarAgenda: new ConsultarAgendaDelDia({
      bloqueos: repositorioDeBloqueos,
      citas: { ocupadasEl: async () => [{ inicioMin: 600, duracionMin: 60 }] },
      horario: {
        obtenerConfiguracion: async () => configuracionDelSalon,
        // Abre de lunes a sabado de 9:00 a 18:00; el domingo esta cerrado.
        horarioDelDia: async (dia) => (dia === DOMINGO ? null : { aperturaMin: 540, cierreMin: 1080 }),
      },
    }, () => new Date('2026-11-09T14:00:00Z')),
    consultarSalon: {
      ejecutar: async () => ({
        informacion: informacionDelSalon,
        reservas: null,
        diasDeAtencion: [],
        preguntas: [],
        versionDelLogo: null,
      }),
    },
    horario: {
      obtenerConfiguracion: async () => ({ ...configuracionDelSalon, citasPorConexionAlDia: CUPO_POR_CONEXION }),
    },
    servicios: { listarActivos: async () => [] },
    logo: { obtener: async () => logoGuardado },
    citas: {
      listarPorTelefonoYCodigo: async (telefono, codigoHash) =>
        telefono === TELEFONO_DE_ANA && codigoHash === hashDeCodigo(CODIGO_DE_ANA) ? [cita] : [],
    },
    agendarCita: {
      ejecutar: async ({ inicio }) => {
        if (inicio === '23:00') throw new Conflicto('Esa hora no se puede.');
        return { cita, codigoDeConsulta: CODIGO_DE_ANA };
      },
    },
    limites: {
      agendar: limiteDeAgendar,
      agendarPorFecha: limiteDeAgendarPorFecha,
      consultarHistorial: new LimitadorPorIp({ intentos: 50, ventanaMs: UNA_HORA }),
    },
  },
  duena: {
    iniciarSesion: {
      ejecutar: async ({ contrasena }) => {
        if (contrasena !== 'correcta') throw new NoAutorizado('Usuario o contrasena incorrectos.');
        return { token: tokenNuevo(), nombre: 'Delmy', expiraEn: new Date().toISOString() };
      },
    },
    verificarSesion: new VerificarSesion(tokens, versiones),
    cerrarSesion: new CerrarSesion(versiones),
    cambiarEstadoDeCita: { ejecutar: async (_id, estado) => ({ ...cita, estado }) },
    // Las reglas las prueba su caso de uso; aqui, lo que es de la API.
    agendarCitaManual: {
      ejecutar: async ({ inicio }) => {
        if (inicio === '23:00') throw new Conflicto('Esa hora ya esta ocupada.');
        return { cita: { ...cita, estado: 'confirmada' }, codigoDeConsulta: CODIGO_DE_ANA };
      },
    },
    citas: { listarEntre: async () => [cita], listarPorCliente: async () => [cita], listarPendientes: async () => [cita] },
    clientes: {
      listar: async () => [],
      obtenerPorId: async (id) => (id === 7 ? new Cliente(7, 'Ana', TELEFONO_DE_ANA, null, new Date()) : null),
    },
    configuracion: {
      servicios: {
        listarTodos: async () => [servicioDelPanel],
        crear: async (datos) => ({ id: 2, activo: true, ...datos }),
        actualizar: async (id, datos) => (id === 1 ? { ...servicioDelPanel, ...datos } : null),
        cambiarActivo: async (id, activo) => (id === 1 ? { ...servicioDelPanel, activo } : null),
      },
      horario: { obtenerSemanal: async () => null },
      salon: { obtener: async () => informacionDelSalon, guardar: async (informacion) => informacion },
      logo: {
        version: async () => logoGuardado?.actualizadoEn ?? null,
        guardar: async ({ tipo, datos }) => {
          logoGuardado = { tipo, datos: Buffer.from(datos), actualizadoEn: VERSION_DEL_LOGO };
          return VERSION_DEL_LOGO;
        },
        eliminar: async () => {
          logoGuardado = null;
        },
      },
      // El caso de uso real, con una transaccion falsa: asi se prueban sus validaciones.
      guardarHorario: new GuardarHorario((trabajo) => trabajo({ guardarSemanal: async () => {} })),
    },
    bloqueos: {
      bloqueos: repositorioDeBloqueos,
      crearBloqueo: new CrearBloqueo({ bloqueos: repositorioDeBloqueos, citas: { listarEntre: async () => [cita] } }),
    },
    // Las reglas (maximo de preguntas, orden completo) las prueban sus casos
    // de uso; aqui se prueba lo que es de la API: leer, validar y responder.
    preguntas: {
      preguntas: {
        listar: async () => [preguntaDelSalon],
        actualizar: async (id, datos) => (id === 3 ? { id, ...datos } : null),
        eliminar: async (id) => id === 3,
      },
      crearPregunta: { ejecutar: async (datos) => ({ id: 4, ...datos }) },
      ordenarPreguntas: { ejecutar: async () => [preguntaDelSalon] },
    },
  },
  // La salud con la base de verdad se prueba en observabilidad.test.ts.
  revisarSalud: { ejecutar: async () => 'ok' },
};
const app = crearApp(dependencias);

// ----- Servidor y ayudantes -----

let servidor: Server;
let base: string;

beforeAll(async () => {
  servidor = app.listen(0);
  await new Promise((listo) => servidor.once('listening', listo));
  base = `http://localhost:${(servidor.address() as AddressInfo).port}/api`;
});

afterAll(() => {
  servidor.close();
});

function pedir(ruta: string, opciones: RequestInit = {}) {
  return fetch(`${base}${ruta}`, opciones);
}

// El encabezado que el frontend manda en cada pedido (proteccion CSRF).
const DEL_FRONTEND = { 'X-Salon-Peticion': '1' };

function conJson(metodo: string, cuerpo: unknown, token?: string): RequestInit {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...DEL_FRONTEND };
  if (token) headers.Cookie = `sesionDuena=${token}`;
  return { method: metodo, headers, body: JSON.stringify(cuerpo) };
}

function conSesion(token = tokenNuevo()): RequestInit {
  return { headers: { Cookie: `sesionDuena=${token}`, ...DEL_FRONTEND } };
}

const solicitudValida = {
  servicioId: 1,
  fecha: '2026-11-10',
  inicio: '10:00',
  contacto: { nombre: 'Ana', telefono: '9999-0000', correo: null },
};

// ----- Pruebas -----

describe('API publica (clienta)', () => {
  it('responde la agenda con el horario y las horas no disponibles', async () => {
    const respuesta = await pedir('/citas/agenda?fecha=2026-11-10');

    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toEqual({
      fecha: '2026-11-10',
      abierto: true,
      apertura: '09:00',
      cierre: '18:00',
      intervaloMin: 30,
      noAntesDe: null,
      ocupadas: [
        { inicio: '10:00', duracionMin: 60 },
        { inicio: '12:00', duracionMin: 60 }, // bloqueo, sin decir el motivo
      ],
    });
  });

  it('muestra cerrado un dia libre, sin revelar el motivo', async () => {
    const cuerpo = await (await pedir('/citas/agenda?fecha=2026-11-11')).json();

    expect(cuerpo).toMatchObject({ abierto: false, ocupadas: [] });
    expect(JSON.stringify(cuerpo)).not.toContain('Feriado');
  });

  it('indica cuando el salon no abre ese dia de la semana', async () => {
    const respuesta = await pedir('/citas/agenda?fecha=2026-11-15');

    expect(await respuesta.json()).toMatchObject({ abierto: false, apertura: null, cierre: null });
  });

  it('agenda una cita, entrega el codigo de consulta y no devuelve datos de contacto', async () => {
    const respuesta = await pedir('/citas', conJson('POST', solicitudValida));
    const cuerpo = await respuesta.json();

    expect(respuesta.status).toBe(201);
    expect(cuerpo.codigoDeConsulta).toBe(CODIGO_DE_ANA);
    expect(cuerpo).not.toHaveProperty('clienta');
    expect(cuerpo).not.toHaveProperty('nombreEscrito');
  });

  it('explica que dato esta mal', async () => {
    const respuesta = await pedir('/citas', conJson('POST', { servicioId: 1, fecha: '10/11/2026' }));

    expect(respuesta.status).toBe(400);
    expect((await respuesta.json()).mensaje).toContain('fecha');
  });

  it('responde 400 si el JSON esta mal formado', async () => {
    const respuesta = await pedir('/citas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{ roto',
    });

    expect(respuesta.status).toBe(400);
  });

  it.each([
    ['nombre muy largo', { contacto: { nombre: 'a'.repeat(121), telefono: '99990000' } }],
    ['telefono muy largo', { contacto: { nombre: 'Ana', telefono: '9'.repeat(40) } }],
    ['correo invalido', { contacto: { nombre: 'Ana', telefono: '99990000', correo: 'malo' } }],
    ['correo muy largo', { contacto: { nombre: 'Ana', telefono: '99990000', correo: `${'a'.repeat(250)}@x.com` } }],
    ['caracter nulo', { contacto: { nombre: 'A\u0000na', telefono: '99990000' } }],
    ['id mas grande que un INTEGER', { servicioId: 3_000_000_000 }],
  ])('responde 400 con %s', async (_caso, cambios) => {
    expect((await pedir('/citas', conJson('POST', { ...solicitudValida, ...cambios }))).status).toBe(400);
  });

  it('responde 413 si el cuerpo es demasiado grande', async () => {
    expect((await pedir('/citas', conJson('POST', { relleno: 'a'.repeat(11_000) }))).status).toBe(413);
  });

  it('responde 404 en una ruta que no existe', async () => {
    expect((await pedir('/no-existe')).status).toBe(404);
  });
});

describe('Seguridad del historial de la clienta', () => {
  it('ya no existe la consulta solo por telefono', async () => {
    expect((await pedir(`/citas?telefono=${TELEFONO_DE_ANA}`)).status).toBe(404);
  });

  it('muestra el historial con telefono y codigo correctos (aunque el codigo venga en minusculas)', async () => {
    const respuesta = await pedir('/citas/consulta', conJson('POST', { telefono: '9999-0000', codigo: 'abcde-23456' }));

    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toHaveLength(1);
  });

  it('con un codigo equivocado responde lista vacia, sin revelar si el telefono existe', async () => {
    const respuesta = await pedir('/citas/consulta', conJson('POST', { telefono: TELEFONO_DE_ANA, codigo: 'ZZZZZ99999' }));

    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toEqual([]);
  });
});

describe('Encabezados de seguridad', () => {
  it('se envian en todas las respuestas', async () => {
    const respuesta = await pedir('/salud');

    expect(respuesta.headers.get('x-content-type-options')).toBe('nosniff');
    expect(respuesta.headers.get('x-frame-options')).toBe('DENY');
    expect(respuesta.headers.get('content-security-policy')).toContain("default-src 'none'");
    expect(respuesta.headers.get('x-powered-by')).toBeNull();
  });

  it.each([
    ['agendar (trae el codigo)', '/citas', conJson('POST', solicitudValida)],
    ['consultar una cita', '/citas/consulta', conJson('POST', { telefono: TELEFONO_DE_ANA, codigo: CODIGO_DE_ANA })],
    ['la agenda del dia', '/citas/agenda?fecha=2026-11-10', {}],
  ])('%s no se guarda en cache', async (_caso, ruta, opciones) => {
    expect((await pedir(ruta, opciones)).headers.get('cache-control')).toBe('no-store');
  });

  it('el panel no se guarda en cache', async () => {
    const respuesta = await pedir('/panel/clientas', conSesion());

    expect(respuesta.headers.get('cache-control')).toBe('no-store');
  });
});

// ----- Frontera entre la vista publica y el panel -----
//
// Al agregar una ruta al panel, agregala tambien aqui. Aunque se olvide, la
// prueba de "rutas que no existen" igual demuestra que la sesion se revisa
// antes de buscar la ruta, asi que nada bajo /panel queda abierto.
const RUTAS_DEL_PANEL: ReadonlyArray<readonly [metodo: string, ruta: string]> = [
  ['GET', '/sesion'],
  ['POST', '/sesion/cerrar'],
  ['GET', '/citas?desde=2026-11-09&hasta=2026-11-15'],
  ['PATCH', '/citas/5/estado'],
  ['POST', '/citas'],
  ['GET', '/clientas'],
  ['GET', '/clientas/7/historial'],
  ['GET', '/servicios'],
  ['POST', '/servicios'],
  ['PUT', '/servicios/1'],
  ['PATCH', '/servicios/1/activo'],
  ['GET', '/citas/pendientes'],
  ['GET', '/salon'],
  ['PUT', '/salon'],
  ['GET', '/horario'],
  ['PUT', '/horario'],
  ['GET', '/bloqueos?desde=2026-11-01&hasta=2026-11-30'],
  ['POST', '/bloqueos'],
  ['DELETE', '/bloqueos/1'],
  ['GET', '/preguntas'],
  ['POST', '/preguntas'],
  ['PUT', '/preguntas/orden'],
  ['PUT', '/preguntas/3'],
  ['DELETE', '/preguntas/3'],
  ['GET', '/salon/logo'],
  ['PUT', '/salon/logo'],
  ['DELETE', '/salon/logo'],
];

// Un token bien firmado pero que vencio hace una hora.
const tokenVencido = new EmisorDeTokens(SECRETO_DE_PRUEBAS, UNA_HORA, () => Date.now() - 2 * UNA_HORA).emitir(
  1,
  'Delmy',
  0,
).token;

const SESIONES_INVALIDAS: ReadonlyArray<readonly [descripcion: string, token: string | undefined]> = [
  ['sin token', undefined],
  ['con un token falso', 'falso.token'],
  ['con un token vencido', tokenVencido],
];

function peticionA(metodo: string, token?: string): RequestInit {
  if (metodo === 'GET' || metodo === 'DELETE') {
    return token ? { method: metodo, ...conSesion(token) } : { method: metodo };
  }
  return conJson(metodo, {}, token);
}

describe('Frontera: el panel exige sesion en todas sus rutas', () => {
  describe.each(SESIONES_INVALIDAS)('%s', (_descripcion, token) => {
    it.each(RUTAS_DEL_PANEL)('%s /panel%s responde 401 sin datos', async (metodo, ruta) => {
      const respuesta = await pedir(`/panel${ruta}`, peticionA(metodo, token));

      expect(respuesta.status).toBe(401);
      expect(Object.keys(await respuesta.json())).toEqual(['mensaje']);
    });
  });

  // Si lo inexistente tambien responde 401 (y no 404), la sesion se revisa
  // ANTES de buscar la ruta: cubre las rutas de hoy y las que se agreguen.
  it.each([
    ['GET', '/panel/no-existe'],
    ['DELETE', '/panel/clientas/7'],
    ['POST', '/panel/exportar'],
    ['GET', '/PANEL/clientas'],
    ['GET', '/panel/clientas/'],
  ])('%s %s responde 401 y no revela si la ruta existe', async (metodo, ruta) => {
    expect((await pedir(ruta, peticionA(metodo))).status).toBe(401);
  });
});

describe('Frontera: las rutas del panel no existen fuera de /panel', () => {
  // Ni siquiera con una sesion valida: el error que se busca evitar es montar
  // un router del panel en el lugar equivocado y dejarlo publico.
  // Las que tambien existen en la API publica, con su propia version: la
  // clienta pide su cita con POST /citas; la duena, con POST /panel/citas.
  const tambienPublicas = ['GET /servicios', 'GET /salon', 'GET /salon/logo', 'POST /citas'];
  const fueraDelPanel = RUTAS_DEL_PANEL.filter(([metodo, ruta]) => !tambienPublicas.includes(`${metodo} ${ruta}`));

  it.each(fueraDelPanel)('%s %s responde 404', async (metodo, ruta) => {
    expect((await pedir(ruta, peticionA(metodo, tokenNuevo()))).status).toBe(404);
  });

  it('GET /servicios publico entrega solo el catalogo publico, nunca el del panel', async () => {
    const respuesta = await pedir('/servicios', conSesion());

    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toEqual([]); // el doble publico no tiene servicios; el del panel, si
  });
});

describe('API del panel (duena)', () => {
  it('inicia sesion y con ese token entra al panel', async () => {
    const login = await pedir('/auth/login', conJson('POST', { usuario: 'delmy', contrasena: 'correcta' }));
    const token = /sesionDuena=([^;]+)/.exec(login.headers.get('set-cookie') ?? '')?.[1];

    const respuesta = await pedir('/panel/citas?desde=2026-11-09&hasta=2026-11-15', conSesion(token));

    expect(respuesta.status).toBe(200);
    const [citaDelPanel] = await respuesta.json();
    expect(citaDelPanel.clienta.nombre).toBe('Ana'); // su ficha
    expect(citaDelPanel.nombreEscrito).toBe('Anita'); // lo que escribieron al agendar
  });

  it('responde 401 con credenciales incorrectas', async () => {
    const login = await pedir('/auth/login', conJson('POST', { usuario: 'delmy', contrasena: 'mal' }));

    expect(login.status).toBe(401);
  });

  it('cambia el estado de una cita', async () => {
    const respuesta = await pedir('/panel/citas/5/estado', conJson('PATCH', { estado: 'confirmada' }, tokenNuevo()));

    expect(respuesta.status).toBe(200);
    expect((await respuesta.json()).estado).toBe('confirmada');
  });

  it('rechaza un estado que no existe', async () => {
    const respuesta = await pedir('/panel/citas/5/estado', conJson('PATCH', { estado: 'borrada' }, tokenNuevo()));

    expect(respuesta.status).toBe(400);
  });

  describe('la duena agenda una cita a mano', () => {
    it('responde 201 con la cita confirmada y el codigo para pasarle a la clienta', async () => {
      // Act
      const respuesta = await pedir('/panel/citas', conJson('POST', solicitudValida, tokenNuevo()));

      // Assert: la cita como la ve el panel (con la ficha de la clienta).
      expect(respuesta.status).toBe(201);
      const creada = await respuesta.json();
      expect(creada).toMatchObject({ id: cita.id, estado: 'confirmada', codigoDeConsulta: CODIGO_DE_ANA });
      expect(creada.clienta.nombre).toBe('Ana');
    });

    it('responde 400 con todos los errores juntos', async () => {
      const sinDatos = { servicioId: 'x', fecha: '2026-13-40', inicio: '25:00', contacto: { nombre: '', telefono: '' } };

      const respuesta = await pedir('/panel/citas', conJson('POST', sinDatos, tokenNuevo()));

      expect(respuesta.status).toBe(400);
      // Servicio, fecha, hora, nombre y telefono: uno por cada campo malo.
      expect((await respuesta.json()).errores).toHaveLength(5);
    });

    it('responde 409 si la hora ya esta ocupada', async () => {
      const ocupada = { ...solicitudValida, inicio: '23:00' };

      const respuesta = await pedir('/panel/citas', conJson('POST', ocupada, tokenNuevo()));

      expect(respuesta.status).toBe(409);
    });
  });

  it('rechaza un rango de fechas al reves', async () => {
    expect((await pedir('/panel/citas?desde=2026-11-15&hasta=2026-11-09', conSesion())).status).toBe(400);
  });

  it('devuelve el historial de una clienta y 404 si no existe', async () => {
    const existente = await pedir('/panel/clientas/7/historial', conSesion());
    const inexistente = await pedir('/panel/clientas/8/historial', conSesion());

    expect(existente.status).toBe(200);
    const { citas } = await existente.json();
    expect(citas).toHaveLength(1);
    expect(citas[0].nombreEscrito).toBe('Anita');
    expect(inexistente.status).toBe(404);
  });
});

describe('Sesion en cookie', () => {
  const entrar = () => pedir('/auth/login', conJson('POST', { usuario: 'delmy', contrasena: 'correcta' }));

  it('el token viaja solo en una cookie que JavaScript no puede leer', async () => {
    const login = await entrar();
    const cookie = login.headers.get('set-cookie');

    expect(Object.keys(await login.json()).sort()).toEqual(['expiraEn', 'nombre']);
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Strict');
    expect(cookie).toContain('Path=/api/panel');
  });

  it('ya no acepta el token en Authorization', async () => {
    const respuesta = await pedir('/panel/clientas', { headers: { Authorization: `Bearer ${tokenNuevo()}` } });

    expect(respuesta.status).toBe(401);
  });

  it.each([
    ['POST', '/panel/sesion/cerrar'],
    ['PUT', '/panel/horario'],
    ['PATCH', '/panel/citas/5/estado'],
    ['POST', '/panel/citas'],
    ['DELETE', '/panel/bloqueos/1'],
  ])('CSRF: %s %s con cookie pero sin el encabezado propio responde 403', async (method, ruta) => {
    const respuesta = await pedir(ruta, { method, headers: { Cookie: `sesionDuena=${tokenNuevo()}` } });

    expect(respuesta.status).toBe(403);
  });

  it('CSRF: otro sitio tampoco puede iniciar sesion', async () => {
    const respuesta = await pedir('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usuario: 'delmy', contrasena: 'correcta' }),
    });

    expect(respuesta.status).toBe(403);
  });

  it('leer con GET no necesita el encabezado', async () => {
    const respuesta = await pedir('/panel/clientas', { headers: { Cookie: `sesionDuena=${tokenNuevo()}` } });

    expect(respuesta.status).toBe(200);
  });
});

describe('API del panel: sesion', () => {
  it('confirma que la sesion sigue valida', async () => {
    const respuesta = await pedir('/panel/sesion', conSesion());

    expect(respuesta.status).toBe(200);
    expect((await respuesta.json()).nombre).toBe('Delmy');
  });

  it('al cerrar sesion, el mismo token deja de servir', async () => {
    const token = tokenNuevo();

    const cierre = await pedir('/panel/sesion/cerrar', { method: 'POST', ...conSesion(token) });
    const despues = await pedir('/panel/sesion', conSesion(token));

    expect(cierre.status).toBe(204);
    expect(cierre.headers.get('set-cookie')).toMatch(/^sesionDuena=;.*Expires=Thu, 01 Jan 1970/);
    expect(despues.status).toBe(401);
  });
});

describe('API del panel: configuracion del salon', () => {
  it('protege la configuracion con la sesion', async () => {
    expect((await pedir('/panel/servicios')).status).toBe(401);
    expect((await pedir('/panel/horario')).status).toBe(401);
  });

  it('lista todos los servicios, incluidos los pausados', async () => {
    const respuesta = await pedir('/panel/servicios', conSesion());

    expect((await respuesta.json())[0]).toHaveProperty('activo', true);
  });

  it('crea un servicio con los datos que define la duena', async () => {
    const nuevo = { nombre: 'Pedicure spa', precio: 400, duracionMin: 90, categoria: 'Pedicure' };

    const respuesta = await pedir('/panel/servicios', conJson('POST', nuevo, tokenNuevo()));

    expect(respuesta.status).toBe(201);
    expect(await respuesta.json()).toMatchObject(nuevo);
  });

  it('explica todos los errores de un servicio invalido', async () => {
    const invalido = { nombre: '', precio: -5, duracionMin: 0 };

    const respuesta = await pedir('/panel/servicios', conJson('POST', invalido, tokenNuevo()));

    expect(respuesta.status).toBe(400);
    expect((await respuesta.json()).errores).toHaveLength(3);
  });

  it.each([
    ['nombre muy largo', { nombre: 'a'.repeat(121) }],
    ['categoria muy larga', { categoria: 'a'.repeat(61) }],
    ['precio que no cabe en la base', { precio: 100_000_000 }],
    ['duracion mayor a un dia', { duracionMin: 1441 }],
  ])('responde 400 con un servicio con %s', async (_caso, cambios) => {
    const servicio = { nombre: 'Pedicure', precio: 400, duracionMin: 90, ...cambios };

    expect((await pedir('/panel/servicios', conJson('POST', servicio, tokenNuevo()))).status).toBe(400);
  });

  it('responde 400 si la direccion viene mal codificada', async () => {
    expect((await pedir('/panel/clientas/%zz/historial', conSesion())).status).toBe(400);
  });

  it('pausa un servicio y responde 404 si no existe', async () => {
    const pausado = await pedir('/panel/servicios/1/activo', conJson('PATCH', { activo: false }, tokenNuevo()));
    const inexistente = await pedir('/panel/servicios/9/activo', conJson('PATCH', { activo: false }, tokenNuevo()));

    expect((await pausado.json()).activo).toBe(false);
    expect(inexistente.status).toBe(404);
  });

  it('avisa que el horario todavia no esta configurado', async () => {
    const respuesta = await pedir('/panel/horario', conSesion());

    expect(await respuesta.json()).toEqual({
      configurado: false,
      zonaHoraria: null,
      intervaloMin: null,
      maxCitasPendientes: null,
      maxServiciosPorCita: null,
      diasDeAnticipacion: null,
      horasParaConfirmar: null,
      citasPorConexionAlDia: null,
      dias: [],
    });
  });

  it('guarda el horario semanal y las reglas que define la duena', async () => {
    const horario = {
      zonaHoraria: 'America/Tegucigalpa',
      intervaloMin: 45,
      maxCitasPendientes: 3,
      maxServiciosPorCita: 4,
      diasDeAnticipacion: 90,
      horasParaConfirmar: 12,
      citasPorConexionAlDia: 7,
      dias: [
        { diaSemana: 6, apertura: '08:00', cierre: '13:00' },
        { diaSemana: 1, apertura: '10:00', cierre: '19:30' },
      ],
    };

    const respuesta = await pedir('/panel/horario', conJson('PUT', horario, tokenNuevo()));

    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toEqual({
      configurado: true,
      zonaHoraria: 'America/Tegucigalpa',
      intervaloMin: 45,
      maxCitasPendientes: 3,
      maxServiciosPorCita: 4,
      diasDeAnticipacion: 90,
      horasParaConfirmar: 12,
      citasPorConexionAlDia: 7,
      dias: [
        { diaSemana: 1, apertura: '10:00', cierre: '19:30' },
        { diaSemana: 6, apertura: '08:00', cierre: '13:00' },
      ],
    });
  });

  it('rechaza un horario donde se cierra antes de abrir', async () => {
    const horario = {
      zonaHoraria: 'America/Tegucigalpa',
      intervaloMin: 30,
      maxCitasPendientes: 2,
      maxServiciosPorCita: 3,
      diasDeAnticipacion: 60, horasParaConfirmar: 24, citasPorConexionAlDia: 5,
      dias: [{ diaSemana: 1, apertura: '18:00', cierre: '09:00' }],
    };

    expect((await pedir('/panel/horario', conJson('PUT', horario, tokenNuevo()))).status).toBe(400);
  });
});

describe('Informacion del salon', () => {
  it('la pagina publica la lee sin sesion y sin guardarla en cache', async () => {
    const respuesta = await pedir('/salon');

    expect(await respuesta.json()).toEqual({
      informacion: informacionDelSalon,
      reservas: null,
      diasDeAtencion: [],
      preguntas: [],
      versionDelLogo: null,
    });
    expect(respuesta.headers.get('cache-control')).toBe('no-store');
  });

  it('la duena la cambia desde el panel', async () => {
    const nueva = {
      nombre: 'Otro nombre',
      marca: '',
      eslogan: 'Otro eslogan',
      descripcion: '',
      telefono: '+504 8888-0000',
      esencia: '  Empezamos en la sala de la casa.  ',
      direccion: '  Colonia Los Alamos, frente a la pulperia  ',
      instagram: ' @salon.delmy ',
      facebook: '',
      tiktok: 'salon_delmy',
    };

    const respuesta = await pedir('/panel/salon', conJson('PUT', nueva, tokenNuevo()));

    expect(await respuesta.json()).toEqual({
      nombre: 'Otro nombre',
      marca: null,
      eslogan: 'Otro eslogan',
      descripcion: null,
      telefono: '88880000',
      esencia: 'Empezamos en la sala de la casa.',
      direccion: 'Colonia Los Alamos, frente a la pulperia',
      instagram: 'salon.delmy',
      facebook: null,
      tiktok: 'salon_delmy',
    });
  });

  it('una esencia vacia se guarda como null: la seccion no se muestra', async () => {
    const respuesta = await pedir('/panel/salon', conJson('PUT', { nombre: 'Salon', esencia: '   ' }, tokenNuevo()));

    expect((await respuesta.json()).esencia).toBeNull();
  });

  it.each([
    { nombre: '' },
    { nombre: 'a'.repeat(81) },
    { nombre: 'Salon', telefono: '123' },
    { nombre: 'Salon', esencia: 'a'.repeat(1501) },
    { nombre: 'Salon', direccion: 'a'.repeat(201) },
    { nombre: 'Salon', instagram: 'https://sitio-falso.com' },
    { nombre: 'Salon', facebook: 'javascript:alert(1)' },
    { nombre: 'Salon', tiktok: 'a'.repeat(25) },
  ])(
    'rechaza %o',
    async (datos) => {
      expect((await pedir('/panel/salon', conJson('PUT', datos, tokenNuevo()))).status).toBe(400);
    },
  );

  it('el panel lista lo pendiente sin depender de un rango de fechas', async () => {
    const respuesta = await pedir('/panel/citas/pendientes', conSesion());

    expect((await respuesta.json())[0].nombreEscrito).toBe('Anita');
  });
});

describe('API del panel: dias libres y bloqueos', () => {
  it('lista los bloqueos con sus motivos', async () => {
    const respuesta = await pedir('/panel/bloqueos?desde=2026-11-01&hasta=2026-11-30', conSesion());

    expect(await respuesta.json()).toContainEqual({
      id: 2,
      desde: '2026-11-10',
      hasta: '2026-11-10',
      inicio: '12:00',
      fin: '13:00',
      motivo: 'Tramite',
    });
  });

  it('crea un bloqueo de un dia y avisa que citas quedan afectadas', async () => {
    const respuesta = await pedir(
      '/panel/bloqueos',
      conJson('POST', { desde: '2026-11-10', motivo: 'Cita medica' }, tokenNuevo()),
    );
    const cuerpo = await respuesta.json();

    expect(respuesta.status).toBe(201);
    expect(cuerpo.bloqueo).toMatchObject({ desde: '2026-11-10', hasta: '2026-11-10', inicio: null, fin: null });
    expect(cuerpo.citasAfectadas[0].clienta.nombre).toBe('Ana');
  });

  it('rechaza un bloqueo con solo hora de inicio', async () => {
    const respuesta = await pedir('/panel/bloqueos', conJson('POST', { desde: '2026-11-10', inicio: '12:00' }, tokenNuevo()));

    expect(respuesta.status).toBe(400);
  });

  it('elimina un bloqueo y responde 404 si no existe', async () => {
    const eliminado = await pedir('/panel/bloqueos/1', { method: 'DELETE', ...conSesion() });
    const inexistente = await pedir('/panel/bloqueos/99', { method: 'DELETE', ...conSesion() });

    expect(eliminado.status).toBe(204);
    expect(inexistente.status).toBe(404);
  });
});

describe('API del panel: preguntas frecuentes', () => {
  it('lista las preguntas', async () => {
    const respuesta = await pedir('/panel/preguntas', conSesion());

    expect(await respuesta.json()).toEqual([preguntaDelSalon]);
  });

  it('agrega una pregunta sin espacios de mas', async () => {
    const datos = { pregunta: '  Aceptan tarjeta?  ', respuesta: ' Si, todas. ' };

    const respuesta = await pedir('/panel/preguntas', conJson('POST', datos, tokenNuevo()));

    expect(respuesta.status).toBe(201);
    expect(await respuesta.json()).toEqual({ id: 4, pregunta: 'Aceptan tarjeta?', respuesta: 'Si, todas.' });
  });

  it.each([
    { pregunta: '', respuesta: 'Si' },
    { pregunta: 'Aceptan tarjeta?', respuesta: '   ' },
    { pregunta: 'a'.repeat(201), respuesta: 'Si' },
    { pregunta: 'Aceptan tarjeta?', respuesta: 'a'.repeat(1001) },
  ])('rechaza la pregunta %o', async (datos) => {
    expect((await pedir('/panel/preguntas', conJson('POST', datos, tokenNuevo()))).status).toBe(400);
  });

  it('edita una pregunta y responde 404 si no existe', async () => {
    const datos = { pregunta: 'Aceptan tarjeta?', respuesta: 'Solo Visa.' };

    const editada = await pedir('/panel/preguntas/3', conJson('PUT', datos, tokenNuevo()));
    const inexistente = await pedir('/panel/preguntas/99', conJson('PUT', datos, tokenNuevo()));

    expect(await editada.json()).toEqual({ id: 3, ...datos });
    expect(inexistente.status).toBe(404);
  });

  it('elimina una pregunta y responde 404 si no existe', async () => {
    const eliminada = await pedir('/panel/preguntas/3', { method: 'DELETE', ...conSesion() });
    const inexistente = await pedir('/panel/preguntas/99', { method: 'DELETE', ...conSesion() });

    expect(eliminada.status).toBe(204);
    expect(inexistente.status).toBe(404);
  });

  it('guarda el nuevo orden y responde la lista ordenada', async () => {
    const respuesta = await pedir('/panel/preguntas/orden', conJson('PUT', { ids: [3] }, tokenNuevo()));

    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toEqual([preguntaDelSalon]);
  });

  it.each([{}, { ids: 'todas' }, { ids: [0] }, { ids: ['3; DROP TABLE'] }])('rechaza el orden %o', async (cuerpo) => {
    expect((await pedir('/panel/preguntas/orden', conJson('PUT', cuerpo, tokenNuevo()))).status).toBe(400);
  });
});

describe('Logo del salon', () => {
  // La imagen viaja tal cual (no como JSON), con su tipo en Content-Type.
  function subirLogo(bytes: Uint8Array, tipo: string) {
    return pedir('/panel/salon/logo', {
      method: 'PUT',
      headers: { 'Content-Type': tipo, Cookie: `sesionDuena=${tokenNuevo()}`, ...DEL_FRONTEND },
      body: new Uint8Array(bytes), // copia con su propio ArrayBuffer, como pide fetch
    });
  }

  const png = Uint8Array.from([...FIRMA_PNG, 1, 2, 3, 4]);

  it('sin logo, la pagina publica responde 404', async () => {
    expect((await pedir('/salon/logo')).status).toBe(404);
  });

  it('la duena sube un PNG y el panel recibe su version', async () => {
    const respuesta = await subirLogo(png, 'image/png');

    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toEqual({ actualizadoEn: VERSION_DEL_LOGO });
    expect(await (await pedir('/panel/salon/logo', conSesion())).json()).toEqual({ actualizadoEn: VERSION_DEL_LOGO });
  });

  it('la pagina publica lo sirve con su tipo exacto y sin dejar adivinar otro', async () => {
    const respuesta = await pedir(`/salon/logo?v=${VERSION_DEL_LOGO}`);

    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.get('content-type')).toBe('image/png');
    expect(respuesta.headers.get('x-content-type-options')).toBe('nosniff');
    expect(respuesta.headers.get('cache-control')).toContain('max-age');
    expect(new Uint8Array(await respuesta.arrayBuffer())).toEqual(png);
  });

  it.each([
    ['un SVG', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'), 'image/svg+xml'],
    ['un HTML que dice ser PNG', Buffer.from('<html><script>alert(1)</script></html>'), 'image/png'],
    ['un PNG enviado como JSON', png, 'application/json'],
  ])('rechaza %s con 400 y deja el logo como estaba', async (_caso, bytes, tipo) => {
    expect((await subirLogo(bytes, tipo)).status).toBe(400);
    expect(logoGuardado?.datos).toEqual(Buffer.from(png));
  });

  it('rechaza una imagen de mas de 300 KB con 413', async () => {
    const enorme = new Uint8Array(300 * 1024 + 1);
    enorme.set(FIRMA_PNG);

    expect((await subirLogo(enorme, 'image/png')).status).toBe(413);
  });

  it('la duena quita el logo y la pagina vuelve a no tenerlo', async () => {
    const respuesta = await pedir('/panel/salon/logo', { method: 'DELETE', ...conSesion() });

    expect(await respuesta.json()).toEqual({ actualizadoEn: null });
    expect((await pedir('/salon/logo')).status).toBe(404);
  });
});

describe('Limite de citas por IP para un mismo dia', () => {
  it('una IP no llena un dia; los intentos fallidos no le gastan cupo', async () => {
    const agendar = async (fecha: string, inicio = '10:00') =>
      (await pedir('/citas', conJson('POST', { ...solicitudValida, fecha, inicio }))).status;

    for (let n = 0; n < 10; n++) expect(await agendar('2026-12-24', '23:00')).toBe(409);
    for (let n = 0; n < CUPO_POR_CONEXION; n++) expect(await agendar('2026-12-24')).toBe(201);
    expect(await agendar('2026-12-24')).toBe(429);
    expect(await agendar('2026-12-26')).toBe(201);
  });
});

// Va al final: agota el limite de agendar de la IP de las pruebas.
describe('Limite de citas por IP', () => {
  it('responde 429 con Retry-After al pasar el limite', async () => {
    // Cada vez otro dia, para llegar al limite por hora y no al de un mismo dia.
    let dia = 0;
    const agendarOtroDia = () =>
      pedir('/citas', conJson('POST', { ...solicitudValida, fecha: `2027-01-${String((dia++ % 28) + 1).padStart(2, '0')}` }));

    let respuesta = await agendarOtroDia();
    while (respuesta.status === 201) {
      respuesta = await agendarOtroDia();
    }

    expect(respuesta.status).toBe(429);
    expect(Number(respuesta.headers.get('retry-after'))).toBeGreaterThan(0);
  });
});

describe('La pagina compilada (un solo servicio en produccion)', () => {
  // Un build de Vite de mentira: index.html y un archivo con huella.
  const carpeta = mkdtempSync(join(tmpdir(), 'pagina-del-salon-'));
  mkdirSync(join(carpeta, 'assets'));
  writeFileSync(join(carpeta, 'index.html'), '<!doctype html><div id="root">pagina del salon</div>');
  writeFileSync(join(carpeta, 'panel.html'), '<!doctype html><div id="root">login del panel</div>');
  writeFileSync(join(carpeta, 'assets', 'index-AbC123.js'), 'console.log("salon")');

  let servidorConPagina: Server;
  let raiz: string;

  beforeAll(async () => {
    servidorConPagina = crearApp(dependencias, { carpetaDeLaPagina: carpeta }).listen(0);
    await new Promise((listo) => servidorConPagina.once('listening', listo));
    raiz = `http://localhost:${(servidorConPagina.address() as AddressInfo).port}`;
  });

  afterAll(() => {
    servidorConPagina.close();
    rmSync(carpeta, { recursive: true, force: true });
  });

  it('GET / devuelve la pagina publica', async () => {
    const respuesta = await fetch(`${raiz}/`);

    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.get('content-type')).toContain('text/html');
    expect(await respuesta.text()).toContain('pagina del salon');
  });

  // panel.html ya trae el formulario de login escrito: sin JavaScript (un
  // buscador, un verificador) se ve el login, nunca datos. Al cargar, React
  // lo reemplaza por el de verdad.
  it.each(['/panel', '/panel/', '/panel/agenda'])('GET %s devuelve el panel, que llega con su login', async (ruta) => {
    const respuesta = await fetch(`${raiz}${ruta}`);

    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.get('content-type')).toContain('text/html');
    expect(respuesta.headers.get('cache-control')).toBe('no-cache');
    expect(await respuesta.text()).toContain('login del panel');
  });

  it.each(['/no-existe', '/panelx', '/admin', '/wp-login.php', '/panel-viejo/agenda'])(
    'GET %s responde 404: la pagina solo tiene / y /panel',
    async (ruta) => {
      const respuesta = await fetch(`${raiz}${ruta}`);

      // Con la misma pagina, para que React muestre su mensaje de "no encontrada".
      expect(respuesta.status).toBe(404);
      expect(respuesta.headers.get('content-type')).toContain('text/html');
      expect(respuesta.headers.get('x-frame-options')).toBe('DENY');
    },
  );

  it('la pagina no lleva la CSP de la API (la romperia), pero nadie puede meterla en un iframe', async () => {
    const { headers } = await fetch(`${raiz}/`);

    // Su CSP completa viene en una meta de index.html; aqui solo lo que una meta no puede.
    expect(headers.get('content-security-policy')).toBe("frame-ancestors 'none'");
    expect(headers.get('x-frame-options')).toBe('DENY');
    expect(headers.get('x-content-type-options')).toBe('nosniff');
    // index.html no se guarda: siempre llega la version nueva.
    expect(headers.get('cache-control')).toBe('no-cache');
  });

  it('los archivos con huella se guardan un anio en el navegador', async () => {
    const respuesta = await fetch(`${raiz}/assets/index-AbC123.js`);

    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.get('cache-control')).toBe('public, max-age=31536000, immutable');
  });

  it('un archivo de /assets que no existe es 404, no la pagina', async () => {
    expect((await fetch(`${raiz}/assets/no-existe.js`)).status).toBe(404);
  });

  it('la API sigue igual: su CSP estricta y un 404 en JSON, nunca la pagina', async () => {
    const salud = await fetch(`${raiz}/api/salud`);
    const inexistente = await fetch(`${raiz}/api/no-existe`);

    expect(salud.headers.get('content-security-policy')).toBe("default-src 'none'; frame-ancestors 'none'");
    expect(inexistente.status).toBe(404);
    expect(await inexistente.json()).toEqual({ mensaje: 'La ruta solicitada no existe.' });
  });

  it('solo GET devuelve la pagina: un POST fuera de /api es 404', async () => {
    expect((await fetch(`${raiz}/panel`, { method: 'POST' })).status).toBe(404);
  });

  it('no deja leer archivos fuera de la carpeta de la pagina', async () => {
    const respuesta = await fetch(`${raiz}/..%2f..%2fpackage.json`);

    expect(await respuesta.text()).not.toContain('dependencies');
  });

  it('sin carpeta (en las pruebas y en desarrollo) no sirve ninguna pagina', async () => {
    const respuesta = await fetch(base.replace(/\/api$/, '/'));

    expect(respuesta.status).toBe(404);
  });
});
