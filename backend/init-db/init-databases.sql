-- Crea las bases de MyWorkoutAS si no existen (idempotente).
-- Lo ejecuta la imagen postgres:14 solo en el primer arranque del volumen.
\set ON_ERROR_STOP on

SELECT 'CREATE DATABASE auth_db'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'auth_db');
\gexec

SELECT 'CREATE DATABASE entreno_db'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'entreno_db');
\gexec

-- Zona horaria de la casa (estandares §12).
ALTER DATABASE auth_db SET timezone TO 'America/Bogota';
ALTER DATABASE entreno_db SET timezone TO 'America/Bogota';
