-- Prueba de la seguridad por filas (RLS) contra un PostgreSQL de verdad.
-- La corre el CI (job docker) despues de aplicar las migraciones:
--
--   docker compose exec -T db psql -v ON_ERROR_STOP=1 -U salon_ci -d beautysalon < backend/test/sql/rls-sin-borrados.sql
--
-- Que se espera: las citas, las cuentas de la duena y el historial de
-- migraciones se pueden leer, crear y (salvo el historial) actualizar, pero
-- NO borrar, aunque lo pida el propio dueno de las tablas.
--
-- En Neon la API entra con el usuario dueno de las tablas, que no es
-- superusuario. En el CI el usuario de compose si lo es (y un superusuario se
-- salta RLS), asi que aqui se imita Neon: un rol comun pasa a ser el dueno.
-- Todo corre en una transaccion que se deshace al final: la base queda igual.

BEGIN;

CREATE ROLE duena_de_las_tablas NOSUPERUSER NOBYPASSRLS;
ALTER TABLE citas OWNER TO duena_de_las_tablas;
ALTER TABLE usuarias OWNER TO duena_de_las_tablas;
ALTER TABLE migraciones OWNER TO duena_de_las_tablas;

-- Datos de prueba, cargados como superusuario.
INSERT INTO clientes (nombre, telefono) VALUES ('Ana', '99990000');
INSERT INTO servicios (nombre, precio, duracion_min) VALUES ('Manicura de prueba', 250, 60);
INSERT INTO citas (cliente_id, servicio_id, fecha, inicio_min, duracion_min, precio, codigo_hash, nombre_escrito)
SELECT clientes.id, servicios.id, DATE '2030-01-07', 600, 60, 250, repeat('a', 64), 'Ana'
FROM clientes, servicios
WHERE clientes.telefono = '99990000' AND servicios.nombre = 'Manicura de prueba';
INSERT INTO usuarias (usuario, nombre, hash_contrasena) VALUES ('prueba', 'Prueba', 'x');

SET ROLE duena_de_las_tablas;

DO $$
DECLARE
  filas integer;
BEGIN
  -- Lo que la API hace todos los dias sigue funcionando.
  SELECT count(*) INTO filas FROM citas;
  IF filas <> 1 THEN RAISE EXCEPTION 'No se pueden leer las citas (%).', filas; END IF;

  UPDATE citas SET estado = 'confirmada' WHERE nombre_escrito = 'Ana';
  GET DIAGNOSTICS filas = ROW_COUNT;
  IF filas <> 1 THEN RAISE EXCEPTION 'No se puede confirmar una cita.'; END IF;

  UPDATE usuarias SET version_sesion = version_sesion + 1 WHERE usuario = 'prueba';
  GET DIAGNOSTICS filas = ROW_COUNT;
  IF filas <> 1 THEN RAISE EXCEPTION 'No se puede cerrar la sesion de la duena.'; END IF;

  -- crear-duena crea o actualiza la cuenta con un upsert.
  INSERT INTO usuarias (usuario, nombre, hash_contrasena) VALUES ('prueba', 'Prueba 2', 'y')
  ON CONFLICT (usuario) DO UPDATE SET nombre = EXCLUDED.nombre;

  SELECT count(*) INTO filas FROM migraciones;
  IF filas = 0 THEN RAISE EXCEPTION 'No se puede leer el historial de migraciones.'; END IF;

  -- Lo que nunca debe pasar.
  DELETE FROM citas;
  GET DIAGNOSTICS filas = ROW_COUNT;
  IF filas <> 0 THEN RAISE EXCEPTION 'Se pudo borrar una cita.'; END IF;

  DELETE FROM usuarias;
  GET DIAGNOSTICS filas = ROW_COUNT;
  IF filas <> 0 THEN RAISE EXCEPTION 'Se pudo borrar la cuenta de la duena.'; END IF;

  DELETE FROM migraciones;
  GET DIAGNOSTICS filas = ROW_COUNT;
  IF filas <> 0 THEN RAISE EXCEPTION 'Se pudo borrar el historial de migraciones.'; END IF;

  UPDATE migraciones SET huella = repeat('0', 64);
  GET DIAGNOSTICS filas = ROW_COUNT;
  IF filas <> 0 THEN RAISE EXCEPTION 'Se pudo reescribir el historial de migraciones.'; END IF;

  RAISE NOTICE 'RLS: se lee, se crea y se actualiza; no se borra.';
END
$$;

RESET ROLE;
ROLLBACK;
