-- Varios servicios en una misma cita: por ejemplo manicura y pedicure,
-- seguidos, con una sola confirmacion y un solo codigo.
--
-- La cita sigue guardando la duracion y el precio TOTAL: asi la regla que
-- impide citas cruzadas (004) y los ingresos funcionan igual. La lista de
-- servicios va en una tabla aparte, con el precio y la duracion de cada uno
-- el dia que se agendo (la misma foto que ya guardaba la cita).
-- citas.servicio_id queda como el primer servicio de la lista.
--
-- Cuantos servicios puede juntar una clienta lo decide la duena en el panel.

ALTER TABLE configuracion_salon
  ADD COLUMN max_servicios_por_cita INTEGER NOT NULL DEFAULT 3,
  ADD CONSTRAINT configuracion_salon_servicios_check CHECK (max_servicios_por_cita BETWEEN 1 AND 10);

CREATE TABLE cita_servicios (
  cita_id INTEGER NOT NULL REFERENCES citas (id),
  orden SMALLINT NOT NULL CHECK (orden BETWEEN 1 AND 10),
  servicio_id INTEGER NOT NULL REFERENCES servicios (id),
  precio NUMERIC(10, 2) NOT NULL CHECK (precio >= 0),
  duracion_min INTEGER NOT NULL CHECK (duracion_min > 0),
  PRIMARY KEY (cita_id, orden),
  CONSTRAINT cita_servicios_sin_repetir UNIQUE (cita_id, servicio_id)
);

-- Para "servicios mas vendidos" y para que la llave foranea no recorra toda la tabla.
CREATE INDEX cita_servicios_por_servicio ON cita_servicios (servicio_id);

-- Las citas que ya existian tenian un solo servicio: pasa a ser su lista.
INSERT INTO cita_servicios (cita_id, orden, servicio_id, precio, duracion_min)
SELECT id, 1, servicio_id, precio, duracion_min FROM citas;

-- La lista es la foto de lo que se agendo: se lee y se anota, nunca se
-- cambia ni se borra (igual que las citas, migracion 012).
ALTER TABLE cita_servicios ENABLE ROW LEVEL SECURITY;
ALTER TABLE cita_servicios FORCE ROW LEVEL SECURITY;
CREATE POLICY cita_servicios_leer ON cita_servicios FOR SELECT USING (true);
CREATE POLICY cita_servicios_anotar ON cita_servicios FOR INSERT WITH CHECK (true);

-- Los privilegios por defecto de la 013 darian tambien UPDATE: aqui solo leer y anotar.
REVOKE ALL ON cita_servicios FROM salon_api;
GRANT SELECT, INSERT ON cita_servicios TO salon_api;
