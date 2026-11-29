-- El logo del salon. Una sola fila, como informacion_salon; sin fila = sin logo
-- (la pagina muestra el nombre corto, como hasta hoy).
--
-- Va en su propia tabla y no en informacion_salon: asi GET /salon no carga
-- la imagen cada vez, solo cuando el navegador la pide aparte.
--
-- Protecciones que repiten las de la API:
-- - solo PNG, JPEG o WebP (nunca SVG: un SVG puede llevar JavaScript);
-- - maximo 300 KB.
-- actualizado_en sirve para que el navegador sepa cuando cambio el logo.

CREATE TABLE logo_salon (
  id BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (id),
  tipo VARCHAR(10) NOT NULL CHECK (tipo IN ('image/png', 'image/jpeg', 'image/webp')),
  datos BYTEA NOT NULL CHECK (octet_length(datos) BETWEEN 1 AND 307200),
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
