-- Seguridad a nivel de filas (RLS): las citas, las cuentas de la duena y el
-- historial de migraciones nunca se borran. Ni un error de la API ni una
-- inyeccion SQL pueden hacerlo: lo impide la base, no el codigo.
--
-- La app no los borra nunca: una cita se cancela o vence cambiando su estado
-- (asi quedan los ingresos y el historial de cada clienta), y la duena cierra
-- sesion subiendo version_sesion.
--
-- Como funciona: con RLS activo, PostgreSQL solo deja hacer lo que alguna
-- politica permite. Hay politicas para leer, crear y actualizar; para DELETE
-- no hay ninguna, asi que un DELETE afecta 0 filas. FORCE hace que valga
-- tambien para el dueno de las tablas, que es el usuario con el que entra la
-- API (sin FORCE, el dueno se salta RLS).
--
-- Si algun dia una migracion necesita borrar de estas tablas, tendra que
-- crear antes una politica de DELETE, a proposito y a la vista.
-- Lo prueba backend/test/sql/rls-sin-borrados.sql en el CI.

ALTER TABLE citas ENABLE ROW LEVEL SECURITY;
ALTER TABLE citas FORCE ROW LEVEL SECURITY;
CREATE POLICY citas_leer ON citas FOR SELECT USING (true);
CREATE POLICY citas_crear ON citas FOR INSERT WITH CHECK (true);
CREATE POLICY citas_actualizar ON citas FOR UPDATE USING (true) WITH CHECK (true);

ALTER TABLE usuarias ENABLE ROW LEVEL SECURITY;
ALTER TABLE usuarias FORCE ROW LEVEL SECURITY;
CREATE POLICY usuarias_leer ON usuarias FOR SELECT USING (true);
CREATE POLICY usuarias_crear ON usuarias FOR INSERT WITH CHECK (true);
CREATE POLICY usuarias_actualizar ON usuarias FOR UPDATE USING (true) WITH CHECK (true);

-- El historial solo crece: cada migracion se anota una vez y no se cambia.
ALTER TABLE migraciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE migraciones FORCE ROW LEVEL SECURITY;
CREATE POLICY migraciones_leer ON migraciones FOR SELECT USING (true);
CREATE POLICY migraciones_anotar ON migraciones FOR INSERT WITH CHECK (true);
