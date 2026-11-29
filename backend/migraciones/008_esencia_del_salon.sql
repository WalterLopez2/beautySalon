-- "Nuestra esencia": el texto largo de la pagina publica donde la duena cuenta
-- quienes son. Opcional (NULL = la seccion no se muestra), sin DEFAULT para
-- no inventar un texto que nadie escribio. El tope es el mismo que valida la API.

ALTER TABLE informacion_salon
  ADD COLUMN esencia VARCHAR(1500);
