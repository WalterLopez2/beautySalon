-- Prueba de los permisos del usuario de la API contra un PostgreSQL de verdad.
-- La corre el CI (job docker) despues de aplicar las migraciones:
--
--   docker compose exec -T db psql -v ON_ERROR_STOP=1 -U salon_ci -d beautysalon < backend/test/sql/usuario-de-la-api.sql
--
-- Que se espera: un usuario en el grupo salon_api (migracion 013) hace todo
-- lo que la API necesita, pero no puede borrar citas ni cuentas, tocar el
-- historial de migraciones, cambiar tablas ni apagar RLS.
-- Todo corre en una transaccion que se deshace al final: la base queda igual.

BEGIN;

CREATE ROLE api_de_prueba LOGIN NOSUPERUSER NOBYPASSRLS IN ROLE salon_api;
SET ROLE api_de_prueba;

DO $$
DECLARE
  filas integer;
  id_cliente integer;
  id_servicio integer;
BEGIN
  -- Lo que la API hace todos los dias.
  INSERT INTO clientes (nombre, telefono) VALUES ('Ana', '99990000') RETURNING id INTO id_cliente;
  INSERT INTO servicios (nombre, precio, duracion_min) VALUES ('Manicura de prueba', 250, 60) RETURNING id INTO id_servicio;
  UPDATE servicios SET precio = 300 WHERE id = id_servicio;
  INSERT INTO citas (cliente_id, servicio_id, fecha, inicio_min, duracion_min, precio, codigo_hash, nombre_escrito)
  VALUES (id_cliente, id_servicio, DATE '2030-01-07', 600, 60, 300, repeat('a', 64), 'Ana');
  UPDATE citas SET estado = 'confirmada' WHERE cliente_id = id_cliente;
  GET DIAGNOSTICS filas = ROW_COUNT;
  IF filas <> 1 THEN RAISE EXCEPTION 'La API no puede confirmar una cita.'; END IF;

  INSERT INTO usuarias (usuario, nombre, hash_contrasena) VALUES ('prueba', 'Prueba', 'x')
  ON CONFLICT (usuario) DO UPDATE SET nombre = EXCLUDED.nombre;
  UPDATE usuarias SET version_sesion = version_sesion + 1 WHERE usuario = 'prueba';

  INSERT INTO bloqueos (desde, hasta, motivo) VALUES (DATE '2030-01-08', DATE '2030-01-08', 'Prueba');
  DELETE FROM bloqueos WHERE motivo = 'Prueba';
  GET DIAGNOSTICS filas = ROW_COUNT;
  IF filas <> 1 THEN RAISE EXCEPTION 'La API no puede quitar un bloqueo.'; END IF;

  SELECT count(*) INTO filas FROM migraciones;
  IF filas = 0 THEN RAISE EXCEPTION 'La API no puede leer el historial de migraciones.'; END IF;

  PERFORM pg_advisory_xact_lock(42);

  -- Se le aplica RLS: no es superusuario ni tiene BYPASSRLS.
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = current_user AND (rolsuper OR rolbypassrls)) THEN
    RAISE EXCEPTION 'El usuario de la API se salta RLS.';
  END IF;

  -- Lo que nunca debe poder hacer: PostgreSQL lo rechaza por falta de permisos.
  BEGIN DELETE FROM citas; RAISE EXCEPTION 'Se pudo borrar una cita.';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;

  BEGIN DELETE FROM usuarias; RAISE EXCEPTION 'Se pudo borrar la cuenta de la duena.';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;

  BEGIN TRUNCATE citas; RAISE EXCEPTION 'Se pudo vaciar la tabla de citas.';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;

  BEGIN INSERT INTO migraciones (nombre, huella) VALUES ('999_falsa.sql', repeat('0', 64));
    RAISE EXCEPTION 'Se pudo anotar una migracion falsa.';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;

  BEGIN DROP TABLE citas; RAISE EXCEPTION 'Se pudo borrar la tabla de citas.';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;

  BEGIN ALTER TABLE citas DISABLE ROW LEVEL SECURITY; RAISE EXCEPTION 'Se pudo apagar RLS.';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;

  BEGIN CREATE TABLE intrusa (id integer); RAISE EXCEPTION 'Se pudo crear una tabla.';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;

  RAISE NOTICE 'Usuario de la API: hace su trabajo y nada mas.';
END
$$;

RESET ROLE;
ROLLBACK;
