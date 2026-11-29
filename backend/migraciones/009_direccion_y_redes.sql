-- Direccion y redes sociales del salon, para el pie de la pagina publica.
-- Todo opcional (NULL = no se muestra), sin DEFAULT para no inventar datos.
--
-- De las redes se guarda solo el usuario (sin @ ni enlace). La pagina arma el
-- enlace con el dominio fijo de cada red, asi nadie puede guardar un enlace
-- a otro sitio (ni un "javascript:"). El CHECK repite la regla de la API como
-- segunda proteccion: solo letras, numeros, punto y guion bajo.

ALTER TABLE informacion_salon
  ADD COLUMN direccion VARCHAR(200),
  ADD COLUMN instagram VARCHAR(30)
    CHECK (instagram ~ '^[A-Za-z0-9._]+$'),
  ADD COLUMN facebook VARCHAR(50)
    CHECK (facebook ~ '^[A-Za-z0-9._]+$'),
  ADD COLUMN tiktok VARCHAR(24)
    CHECK (tiktok ~ '^[A-Za-z0-9._]+$');
