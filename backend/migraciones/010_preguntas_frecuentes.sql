-- Preguntas frecuentes de la pagina publica. Las escribe la duena en el
-- panel; si no hay ninguna, la seccion no se muestra.
--
-- "posicion" es el orden en que salen (la duena las sube y baja). No es
-- UNIQUE a proposito: al reordenar se reescriben todas en una transaccion, y
-- un UNIQUE haria chocar dos posiciones a mitad del cambio. Si dos quedaran
-- iguales, el id desempata.
-- Los topes de largo son los mismos que valida la API.

CREATE TABLE preguntas_frecuentes (
  id SERIAL PRIMARY KEY,
  pregunta VARCHAR(200) NOT NULL CHECK (pregunta <> ''),
  respuesta VARCHAR(1000) NOT NULL CHECK (respuesta <> ''),
  posicion INTEGER NOT NULL CHECK (posicion >= 0)
);

CREATE INDEX preguntas_frecuentes_posicion_idx ON preguntas_frecuentes (posicion, id);
