-- "Muy fácil" deja que el plan suba el ritmo tras dos semanas cómodas.
ALTER TABLE mwas_sesion DROP CONSTRAINT mwas_sesion_sensacion_check;
ALTER TABLE mwas_sesion ADD CONSTRAINT mwas_sesion_sensacion_check
    CHECK (sensacion IN ('facil', 'bien', 'cansancio', 'dolor'));
