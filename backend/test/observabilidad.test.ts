// Observabilidad por HTTP real, con una base de datos falsa:
// - /api/salud dice la verdad: 503 si la base no responde;
// - cada pedido deja una linea de registro (JSON) con metodo, ruta, codigo y
//   duracion. Nada de datos personales: ni el cuerpo (telefonos, nombres,
//   contrasenas), ni la query, ni las cookies, ni la IP.
//
// Dobles de prueba: `query` es un stub; `registrar` es un spy; `medir` es un
// reloj falso que devuelve los instantes que se le indican.

import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { crearApp, type OpcionesDeLaApp } from '../src/app';
import type { BaseDeDatos } from '../src/compartido/baseDeDatos/baseDeDatos';
import type { Configuracion } from '../src/configuracion';
import { crearDependencias } from '../src/contenedor';

// Clave de mentira: 32 letras iguales. Un texto que parezca aleatorio lo
// marcaria gitleaks como un secreto real.
const CONFIGURACION = {
  secretoDeTokens: 'x'.repeat(32),
  duracionDeSesionMs: 60_000,
} as Configuracion;

const BASE_SANA = async () => ({ rows: [], rowCount: 0 });
const BASE_CAIDA = async () => {
  throw new Error('connect ECONNREFUSED 10.0.0.5:5432');
};

let servidor: Server | undefined;

afterEach(() => {
  servidor?.close();
});

async function levantar({
  query = BASE_SANA,
  opciones = {},
}: { query?: () => Promise<unknown>; opciones?: OpcionesDeLaApp } = {}) {
  const baseDeDatos = { query: vi.fn(query) } as unknown as BaseDeDatos;
  servidor = crearApp(crearDependencias(baseDeDatos, CONFIGURACION), opciones).listen(0, '127.0.0.1');
  await new Promise((listo) => servidor?.once('listening', listo));
  const raiz = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
  return (ruta: string, inicio: RequestInit = {}) => fetch(`${raiz}${ruta}`, inicio);
}

// Levanta la API con un registro espia y devuelve las lineas ya leidas.
async function levantarConRegistro(otras: Omit<OpcionesDeLaApp, 'registrar'> = {}, query = BASE_SANA) {
  const registrar = vi.fn<(linea: string) => void>();
  const pedir = await levantar({ query, opciones: { ...otras, registrar } });
  const lineas = () => registrar.mock.calls.map(([linea]) => JSON.parse(linea) as Record<string, unknown>);
  return { pedir, registrar, lineas };
}

// La linea se escribe cuando termina la respuesta: puede llegar un instante
// despues de que el cliente ya la leyo.
async function esperarLineas(registrar: { mock: { calls: unknown[] } }, cuantas: number) {
  await vi.waitFor(() => expect(registrar.mock.calls).toHaveLength(cuantas));
}

describe('GET /api/salud', () => {
  it('responde 200 si la base de datos responde', async () => {
    const pedir = await levantar();

    const respuesta = await pedir('/api/salud');

    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toEqual({ estado: 'ok' });
  });

  it('responde 503 si la base no responde, sin contar el motivo', async () => {
    const pedir = await levantar({ query: BASE_CAIDA });

    const respuesta = await pedir('/api/salud');

    expect(respuesta.status).toBe(503);
    const texto = await respuesta.text();
    expect(JSON.parse(texto)).toEqual({ estado: 'sin-base-de-datos' });
    expect(texto).not.toContain('ECONNREFUSED');
  });

  it('nunca se guarda en cache: cada revision tiene que llegar a la base', async () => {
    const pedir = await levantar();

    const respuesta = await pedir('/api/salud');

    expect(respuesta.headers.get('cache-control')).toBe('no-store');
  });
});

describe('Registro de pedidos', () => {
  it('deja una linea por pedido con metodo, ruta, codigo y duracion', async () => {
    const medir = vi.fn<() => number>().mockReturnValueOnce(100).mockReturnValueOnce(112.6);
    const { pedir, registrar, lineas } = await levantarConRegistro({ medir });

    await pedir('/api/no-existe');

    await esperarLineas(registrar, 1);
    expect(lineas()).toEqual([{ metodo: 'GET', ruta: '/api/no-existe', codigo: 404, duracionMs: 13 }]);
  });

  it('la ruta va sin la query', async () => {
    const { pedir, registrar, lineas } = await levantarConRegistro();

    await pedir('/api/no-existe?telefono=99990000');

    await esperarLineas(registrar, 1);
    expect(lineas()[0]?.ruta).toBe('/api/no-existe');
  });

  it('no guarda el cuerpo ni las cookies', async () => {
    const { pedir, registrar } = await levantarConRegistro();

    await pedir('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: 'sesion=token-secreto' },
      body: JSON.stringify({ usuario: 'delmy', contrasena: 'contrasena-secreta' }),
    });

    await esperarLineas(registrar, 1);
    const linea = String(registrar.mock.calls[0]?.[0]);
    expect(linea).not.toContain('delmy');
    expect(linea).not.toContain('contrasena-secreta');
    expect(linea).not.toContain('token-secreto');
  });

  it('recorta las rutas muy largas: nadie llena el registro con un pedido', async () => {
    const { pedir, registrar, lineas } = await levantarConRegistro();

    await pedir(`/${'a'.repeat(500)}`);

    await esperarLineas(registrar, 1);
    expect(lineas()[0]?.ruta).toBe(`/${'a'.repeat(199)}`);
  });

  it('tambien registra lo que se rechaza antes de llegar a las rutas (HTTPS)', async () => {
    const { pedir, registrar, lineas } = await levantarConRegistro({ soloHttps: true, proxiesDeConfianza: 1 });

    await pedir('/api/servicios', { headers: { 'X-Forwarded-Proto': 'http' } });

    await esperarLineas(registrar, 1);
    expect(lineas()[0]).toMatchObject({ metodo: 'GET', ruta: '/api/servicios', codigo: 403 });
  });

  it('no registra las revisiones de salud que salen bien: Render las hace a cada rato', async () => {
    const { pedir, registrar, lineas } = await levantarConRegistro();

    await pedir('/api/salud');
    await pedir('/api/no-existe');

    await esperarLineas(registrar, 1);
    expect(lineas()[0]?.ruta).toBe('/api/no-existe');
  });

  it('si registra la revision de salud que falla', async () => {
    const { pedir, registrar, lineas } = await levantarConRegistro({}, BASE_CAIDA);

    await pedir('/api/salud');

    await esperarLineas(registrar, 1);
    expect(lineas()[0]).toMatchObject({ ruta: '/api/salud', codigo: 503 });
  });
});
