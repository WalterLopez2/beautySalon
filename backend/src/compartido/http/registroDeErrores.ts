// Que se guarda de un error inesperado (500): lo justo para encontrar el
// problema en los Logs de Render, nunca datos de las clientas.
//
// Un error de PostgreSQL trae en `detail` el valor que fallo (por ejemplo,
// "Key (telefono)=(99887766) already exists") y a veces tambien en el mensaje.
// Por eso de esos errores solo se guarda el codigo SQLSTATE, la restriccion y
// la tabla: con eso alcanza para saber que paso y donde.

import pg from 'pg';

const LARGO_MAXIMO_DEL_MENSAJE = 300;
const LINEAS_DE_PILA = 5;

export interface ResumenDeError {
  tipo: string;
  codigo?: string;
  restriccion?: string;
  tabla?: string;
  mensaje?: string;
  pila?: string[];
}

export function resumirError(error: unknown): ResumenDeError {
  if (error instanceof pg.DatabaseError) {
    // Los campos que la base no mande quedan fuera de la linea: JSON.stringify
    // omite lo que es undefined.
    return { tipo: 'DatabaseError', codigo: error.code, restriccion: error.constraint, tabla: error.table };
  }
  if (error instanceof Error) {
    return {
      tipo: error.name,
      mensaje: error.message.slice(0, LARGO_MAXIMO_DEL_MENSAJE),
      pila: lineasDePila(error.stack),
    };
  }
  // Algo lanzado que no es un Error: no se sabe que trae, asi que no se guarda.
  return { tipo: 'desconocido' };
}

// Solo las lineas "at funcion (archivo:linea)": la primera repite el mensaje.
function lineasDePila(pila = ''): string[] {
  return pila
    .split('\n')
    .map((linea) => linea.trim())
    .filter((linea) => linea.startsWith('at '))
    .slice(0, LINEAS_DE_PILA);
}
