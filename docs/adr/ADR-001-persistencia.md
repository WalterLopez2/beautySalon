# ADR-001: Usar PostgreSQL con SQL propio y migraciones numeradas en vez de SQLite o un ORM

- **Estado:** Aceptada
- **Fecha:** 2026-11
- **Relacionada:** [Arquitectura](../arquitectura.md)

## Contexto

El corazón del producto es la agenda: varias clientas reservan desde su celular al mismo tiempo, y **dos citas no pueden quedar a la misma hora**. Si eso pasa, una clienta llega al salón y no la pueden atender, y la dueña pierde su confianza.

Revisar en el código "¿está libre esa hora?" antes de guardar no alcanza. Si dos clientas reservan las 10:00 en el mismo instante, las dos revisiones dicen "libre" y las dos citas se guardan. Ese error no aparece en las pruebas del día a día, solo con tráfico real.

Además, la dueña configura todo desde el panel (servicios, horario, redes, logo), y un error en el código no debe poder guardar datos inválidos, como un precio negativo, un usuario de Instagram con `/` o un logo de 5 MB.

Opciones evaluadas:

| Opción | A favor | En contra |
|---|---|---|
| **SQLite embebido** | Sin servidor, un archivo, fácil de instalar | No tiene restricciones de exclusión por rango: no puede impedir por sí solo dos citas cruzadas. Una sola escritura a la vez |
| **PostgreSQL con un ORM** (Prisma, TypeORM) | Menos SQL a mano, modelos generados | El ORM esconde las consultas y no expresa bien `EXCLUDE USING gist` ni los `CHECK` con expresiones regulares: igual habría que escribir SQL |
| **PostgreSQL con SQL propio** (`pg`) | Restricciones fuertes en la base, consultas visibles y con parámetros | Más SQL a mano, y hace falta un servidor de PostgreSQL |

## Decisión

**Usamos PostgreSQL con el cliente `pg`, SQL escrito a mano con parámetros (`$1`, `$2`) y migraciones numeradas en `backend/migraciones/`.**

- La regla "dos citas no se cruzan" vive **en la base**, con una restricción de exclusión (`004_citas_sin_cruce.sql`):
  ```sql
  ALTER TABLE citas
    ADD CONSTRAINT citas_sin_cruce EXCLUDE USING gist (
      fecha WITH =,
      int4range(inicio_min, inicio_min + duracion_min) WITH &&
    ) WHERE (...estados que ocupan la hora...);
  ```
  Si dos reservas llegan a la vez, PostgreSQL acepta una y rechaza la otra. La API traduce ese rechazo a un **409**, y la clienta ve "esa hora ya se ocupó".
- Cada dato que configura la dueña tiene su `CHECK` en la base, además de la validación de la API (por ejemplo: usuario de red `~ '^[A-Za-z0-9._]+$'`, logo `octet_length BETWEEN 1 AND 307200`).
- Las migraciones son archivos numerados (`001_...` a `011_...`) que se aplican una sola vez, en orden, con `pnpm db:preparar`. **Una migración aplicada nunca se edita**: cada cambio es una migración nueva.
- Los repositorios viven detrás de interfaces (puerto `Consultor`). Los casos de uso no conocen PostgreSQL, y las pruebas unitarias usan dobles en memoria.

## Consecuencias

**Positivas**

- Una cita cruzada es **imposible**, aunque el código tenga un error o lleguen dos pedidos en el mismo milisegundo. Una prueba de `repositorioCitas` revisa que el rechazo de PostgreSQL (código `23P01`) se convierta en un `Conflicto` (409) y no en un error 500.
- La base es la última línea de defensa: aunque alguien se salte la API, no puede guardar datos que rompan las reglas.
- Cada consulta se puede leer y revisar en el código. Todas van con parámetros, nunca concatenando texto, así que no hay inyección SQL.
- El historial de la base está en Git: cualquiera ve qué cambió, cuándo y por qué, migración por migración.

**Negativas (lo que sacrificamos)**

- **Instalar es más pesado que con SQLite**: la dueña (o quien la ayude) necesita un servidor de PostgreSQL, o un servicio administrado, y activar la extensión `btree_gist`.
- **Más código a mano**: cada repositorio escribe su SQL y su conversión de filas a objetos, que un ORM haría solo.
- **Atados a PostgreSQL**: `EXCLUDE USING gist`, `int4range` y `array_position` no existen en otras bases. Cambiar de motor obligaría a reescribir esas reglas.
- La restricción de exclusión solo actúa en una base PostgreSQL de verdad. Las pruebas automáticas simulan su respuesta para no depender de un servidor, así que la regla en sí se comprueba al preparar la base, no en CI.

**Por qué valió la pena para la clienta del proyecto**

Para un salón, una cita cruzada es el peor error posible: una clienta que fue en vano no vuelve y lo cuenta. Instalar PostgreSQL se hace una sola vez. Una agenda que puede mostrar la misma hora a dos personas sería un riesgo todos los días.
