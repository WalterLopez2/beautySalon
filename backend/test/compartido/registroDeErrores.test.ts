// Registro de los errores inesperados (500). Se guarda lo justo para
// encontrar el problema, nunca datos de las clientas: un error de PostgreSQL
// trae en `detail` (y a veces en el mensaje) el valor que fallo, por ejemplo
// un telefono. La persona solo ve un mensaje generico.

import type { Request, Response } from 'express';
import pg from 'pg';
import { describe, expect, it, vi } from 'vitest';
import { crearManejadorDeErrores } from '../../src/compartido/http/manejadorDeErrores';
import { resumirError } from '../../src/compartido/http/registroDeErrores';

const TELEFONO = '99887766';

function errorDeLaBase(mensaje: string, datos: Partial<pg.DatabaseError>): pg.DatabaseError {
  return Object.assign(new pg.DatabaseError(mensaje, 0, 'error'), datos);
}

const TELEFONO_REPETIDO = errorDeLaBase('duplicate key value violates unique constraint "clientes_telefono_unico"', {
  code: '23505',
  detail: `Key (telefono)=(${TELEFONO}) already exists.`,
  constraint: 'clientes_telefono_unico',
  table: 'clientes',
  schema: 'public',
});

describe('resumirError', () => {
  it('de un error de la base guarda el codigo, la restriccion y la tabla, sin el detalle', () => {
    expect(resumirError(TELEFONO_REPETIDO)).toEqual({
      tipo: 'DatabaseError',
      codigo: '23505',
      restriccion: 'clientes_telefono_unico',
      tabla: 'clientes',
    });
    expect(JSON.stringify(resumirError(TELEFONO_REPETIDO))).not.toContain(TELEFONO);
  });

  it('tampoco guarda el mensaje de la base, que puede traer el valor que fallo', () => {
    const error = errorDeLaBase(`invalid input syntax for type integer: "${TELEFONO}"`, { code: '22P02' });

    expect(resumirError(error)).toEqual({ tipo: 'DatabaseError', codigo: '22P02' });
  });

  it('de un error del codigo guarda el tipo, el mensaje y donde paso', () => {
    const error = new TypeError("Cannot read properties of undefined (reading 'precio')");

    const resumen = resumirError(error);

    expect(resumen.tipo).toBe('TypeError');
    expect(resumen.mensaje).toBe("Cannot read properties of undefined (reading 'precio')");
    expect(resumen.pila?.length).toBeGreaterThan(0);
    expect(resumen.pila?.length).toBeLessThanOrEqual(5);
    expect(resumen.pila?.every((linea) => linea.startsWith('at '))).toBe(true);
  });

  it('recorta los mensajes largos a 300 caracteres', () => {
    expect(resumirError(new Error('x'.repeat(1000))).mensaje).toHaveLength(300);
  });

  it('de algo que no es un Error no guarda su contenido', () => {
    expect(resumirError({ telefono: TELEFONO })).toEqual({ tipo: 'desconocido' });
    expect(resumirError(TELEFONO)).toEqual({ tipo: 'desconocido' });
  });
});

describe('manejador de errores 500', () => {
  function responder(error: unknown) {
    const lineas: string[] = [];
    const respuesta = { status: vi.fn(), json: vi.fn() };
    respuesta.status.mockReturnValue(respuesta);
    const peticion = { method: 'POST', path: '/api/citas' } as Request;

    crearManejadorDeErrores((linea) => lineas.push(linea))(error, peticion, respuesta as unknown as Response, () => {});
    return { lineas, respuesta };
  }

  it('registra una sola linea JSON con el pedido y el resumen del error', () => {
    const { lineas } = responder(TELEFONO_REPETIDO);

    expect(lineas).toHaveLength(1);
    expect(JSON.parse(lineas[0] ?? '')).toEqual({
      nivel: 'error',
      metodo: 'POST',
      ruta: '/api/citas',
      tipo: 'DatabaseError',
      codigo: '23505',
      restriccion: 'clientes_telefono_unico',
      tabla: 'clientes',
    });
    expect(lineas[0]).not.toContain(TELEFONO);
  });

  it('a la persona solo le contesta un 500 con el mensaje generico', () => {
    const { respuesta } = responder(TELEFONO_REPETIDO);

    expect(respuesta.status).toHaveBeenCalledWith(500);
    expect(respuesta.json).toHaveBeenCalledWith({ mensaje: 'Ocurrio un error inesperado. Intenta de nuevo en un momento.' });
  });

  it('los errores esperados (por ejemplo, datos invalidos) no se registran', () => {
    const { lineas } = responder(Object.assign(new SyntaxError('JSON malo'), { type: 'entity.parse.failed' }));

    expect(lineas).toEqual([]);
  });
});
