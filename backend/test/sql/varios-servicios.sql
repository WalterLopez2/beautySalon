-- Prueba de la tabla cita_servicios (migracion 014) contra un PostgreSQL de verdad.
-- La corre el CI (job docker) despues de aplicar las migraciones y de la prueba
-- de punta a punta:
--
--   docker compose exec -T db psql -v ON_ERROR_STOP=1 -U salon_ci -d beautysalon < backend/test/sql/varios-servicios.sql
--
-- Que se espera:
-- - toda cita, vieja o nueva, tiene su lista de servicios, y la suma coincide
--   con la duracion y el precio de la cita;
-- - el usuario de la API puede guardar y leer la lista, pero no cambiarla ni
--   borrarla: es la foto de lo que se agendo;
-- - la base no acepta el mismo servicio dos veces en una cita ni un orden raro.
-- Todo corre en una transaccion que se deshace al final: la base queda igual.

BEGIN;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM citas c WHERE NOT EXISTS (SELECT 1 FROM cita_servicios cs WHERE cs.cita_id = c.id)
  ) THEN
    RAISE EXCEPTION 'Hay citas sin su lista de servicios.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM citas c
    JOIN cita_servicios cs ON cs.cita_id = c.id
    GROUP BY c.id, c.duracion_min, c.precio
    HAVING sum(cs.duracion_min) <> c.duracion_min OR sum(cs.precio) <> c.precio
  ) THEN
    RAISE EXCEPTION 'La suma de los servicios no coincide con la cita.';
  END IF;
END $$;

CREATE ROLE api_de_prueba_servicios LOGIN NOSUPERUSER NOBYPASSRLS IN ROLE salon_api;
SET ROLE api_de_prueba_servicios;

DO $$
DECLARE
  filas integer;
  id_cliente integer;
  id_manicura integer;
  id_pedicure integer;
  id_cita integer;
BEGIN
  INSERT INTO clientes (nombre, telefono) VALUES ('Ana', '99990001') RETURNING id INTO id_cliente;
  INSERT INTO servicios (nombre, precio, duracion_min) VALUES ('Manicura de prueba', 250, 60) RETURNING id INTO id_manicura;
  INSERT INTO servicios (nombre, precio, duracion_min) VALUES ('Pedicure de prueba', 300, 75) RETURNING id INTO id_pedicure;
  INSERT INTO citas (cliente_id, servicio_id, fecha, inicio_min, duracion_min, precio, codigo_hash, nombre_escrito)
  VALUES (id_cliente, id_pedicure, DATE '2030-01-07', 600, 135, 550, repeat('b', 64), 'Ana')
  RETURNING id INTO id_cita;

  INSERT INTO cita_servicios (cita_id, orden, servicio_id, precio, duracion_min)
  VALUES (id_cita, 1, id_pedicure, 300, 75), (id_cita, 2, id_manicura, 250, 60);

  SELECT count(*) INTO filas FROM cita_servicios WHERE cita_id = id_cita;
  IF filas <> 2 THEN RAISE EXCEPTION 'La API no puede leer los servicios de la cita.'; END IF;

  BEGIN
    INSERT INTO cita_servicios (cita_id, orden, servicio_id, precio, duracion_min) VALUES (id_cita, 3, id_manicura, 250, 60);
    RAISE EXCEPTION 'Se pudo repetir un servicio en la misma cita.';
  EXCEPTION WHEN unique_violation THEN NULL; END;

  BEGIN
    INSERT INTO cita_servicios (cita_id, orden, servicio_id, precio, duracion_min) VALUES (id_cita, 0, id_manicura, 250, 60);
    RAISE EXCEPTION 'Se pudo guardar un servicio con orden 0.';
  EXCEPTION WHEN check_violation OR unique_violation THEN NULL; END;

  BEGIN UPDATE cita_servicios SET precio = 1 WHERE cita_id = id_cita; RAISE EXCEPTION 'Se pudo cambiar el precio guardado.';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;

  BEGIN DELETE FROM cita_servicios; RAISE EXCEPTION 'Se pudo borrar la lista de servicios.';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;

RESET ROLE;
ROLLBACK;
