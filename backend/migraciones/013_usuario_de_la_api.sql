-- Grupo de permisos de la API: lo justo para su trabajo diario.
--
-- La API entra con su propio usuario (pnpm crear-usuario-api), que pertenece
-- a este grupo. No es dueno de las tablas ni tiene BYPASSRLS: RLS se le
-- aplica, no puede cambiar ni borrar tablas, y no puede borrar citas ni
-- cuentas (ni siquiera tiene permiso de DELETE en ellas). Las migraciones
-- siguen corriendo con el usuario dueno (MIGRACIONES_DB_USER).
--
-- NOLOGIN: nadie entra como salon_api; es solo un paquete de permisos, sin
-- contrasena. Los roles son de todo el servidor, por eso el IF NOT EXISTS.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'salon_api') THEN
    CREATE ROLE salon_api NOLOGIN NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE;
  END IF;
END
$$;

GRANT USAGE ON SCHEMA public TO salon_api;

GRANT SELECT, INSERT, UPDATE ON
  bloqueos, citas, clientes, configuracion_salon, horario_semanal,
  informacion_salon, logo_salon, preguntas_frecuentes, servicios, usuarias
TO salon_api;

-- Solo donde la duena quita algo desde el panel. Citas y cuentas, nunca.
GRANT DELETE ON bloqueos, clientes, horario_semanal, logo_salon, preguntas_frecuentes TO salon_api;

-- El historial de migraciones solo se lee (lo usa pnpm exportar-esquema).
GRANT SELECT ON migraciones TO salon_api;

-- Los SERIAL de las tablas.
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO salon_api;

-- Tablas futuras: leer, crear y actualizar. DELETE se da a mano, tabla por tabla.
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE ON TABLES TO salon_api;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO salon_api;
