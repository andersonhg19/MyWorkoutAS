-- ============================================================================
-- V2 — Semilla: roles, modulos, paginas, permisos y ajustes de la instalacion
-- ============================================================================
--
-- Las CUENTAS no se siembran aqui: las crea LoadData al arrancar, con las
-- contrasenas que llegan por variables de entorno (SEED_*_PASSWORD). Una
-- contrasena en una migracion queda en el repositorio para siempre.
--
-- Las paginas llevan el nombre de ruta EXACTO de la pantalla de la web
-- (ElMenuLlevaAPantallasQueExistenTest compara esta lista con el navegador del
-- frontend cuando lo encuentra). Una linea SELECT por pagina, a proposito: esa
-- prueba lee este fichero linea a linea.
--
-- Sintaxis valida tal cual en PostgreSQL y en H2.
-- ============================================================================

INSERT INTO mwas_auth_role (name, description, active, created_at, updated_at)
VALUES ('ADMIN', 'Administra usuarios, roles y módulos de la plataforma', TRUE,
        CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

INSERT INTO mwas_auth_role (name, description, active, created_at, updated_at)
VALUES ('USER', 'Entrena y ve sus propios datos', TRUE,
        CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

INSERT INTO mwas_auth_module (code, name, icon, sort_order, active, created_at, updated_at) VALUES
    ('entreno', 'Entreno', 'activity', 1, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('administracion', 'Administración', 'shield', 9, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

INSERT INTO mwas_auth_page (module_id, code, name, route, icon, in_menu, sort_order, active, created_at, updated_at)
SELECT m.id, p.code, p.name, p.route, p.icon, p.in_menu, p.sort_order, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM mwas_auth_module m
JOIN (
    SELECT 'entreno' AS modulo, 'hoy' AS code, 'Hoy' AS name, 'Hoy' AS route, 'sun' AS icon, TRUE AS in_menu, 1 AS sort_order UNION ALL
    SELECT 'entreno', 'planes', 'Planes', 'Planes', 'map', TRUE, 2 UNION ALL
    SELECT 'entreno', 'amigos', 'Amigos', 'Amigos', 'users', TRUE, 3 UNION ALL
    SELECT 'entreno', 'perfil', 'Perfil', 'Perfil', 'user', TRUE, 4 UNION ALL
    SELECT 'entreno', 'consola', 'Entrenar', 'Consola', 'play', FALSE, 10 UNION ALL
    SELECT 'entreno', 'resumen', 'Resumen', 'Resumen', 'check', FALSE, 11 UNION ALL
    SELECT 'entreno', 'historial', 'Historial', 'Historial', 'clock', FALSE, 12 UNION ALL
    SELECT 'administracion', 'admin-usuarios', 'Usuarios', 'AdminUsers', 'users', TRUE, 1 UNION ALL
    SELECT 'administracion', 'admin-roles', 'Roles', 'AdminRoles', 'key', TRUE, 2 UNION ALL
    SELECT 'administracion', 'admin-modulos', 'Módulos', 'AdminModules', 'grid', TRUE, 3 UNION ALL
    SELECT 'administracion', 'admin-auditoria', 'Auditoría', 'AdminAudit', 'file-text', TRUE, 4 UNION ALL
    SELECT 'administracion', 'admin-idiomas', 'Idiomas', 'AdminLanguages', 'globe', TRUE, 5
) p ON p.modulo = m.code;

-- USER y ADMIN entrenan con todos los permisos.
INSERT INTO mwas_auth_role_permission (role_id, page_id, can_read, can_create, can_update, can_delete, active, created_at, updated_at)
SELECT r.id, pg.id, TRUE, TRUE, TRUE, TRUE, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM mwas_auth_role r
CROSS JOIN mwas_auth_page pg
JOIN mwas_auth_module m ON m.id = pg.module_id
WHERE r.name IN ('USER', 'ADMIN')
  AND m.code = 'entreno';

-- Solo ADMIN administra. La auditoria es de solo lectura: una linea de
-- auditoria que se puede editar o borrar desde la aplicacion no prueba nada.
INSERT INTO mwas_auth_role_permission (role_id, page_id, can_read, can_create, can_update, can_delete, active, created_at, updated_at)
SELECT r.id, pg.id, TRUE, TRUE, TRUE, TRUE, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM mwas_auth_role r
CROSS JOIN mwas_auth_page pg
JOIN mwas_auth_module m ON m.id = pg.module_id
WHERE r.name = 'ADMIN'
  AND m.code = 'administracion'
  AND pg.code <> 'admin-auditoria';

INSERT INTO mwas_auth_role_permission (role_id, page_id, can_read, can_create, can_update, can_delete, active, created_at, updated_at)
SELECT r.id, p.id, TRUE, FALSE, FALSE, FALSE, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM mwas_auth_role r
CROSS JOIN mwas_auth_page p
WHERE r.name = 'ADMIN'
  AND p.code = 'admin-auditoria';

INSERT INTO mwas_auth_app_config (config_key, config_value, description, active, created_at, updated_at) VALUES
    ('app.name', 'MyWorkoutAS', 'Nombre que ve el usuario', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('app.locale', 'es-CO', 'Cómo se muestran fechas y números', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
