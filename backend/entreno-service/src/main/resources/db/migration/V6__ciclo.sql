-- Ciclo menstrual: un registro por dia con la regla, los sintomas y la energia. Solo lo ve su duena: nunca sale
-- en la casa ni en los avisos. Sirve para ofrecer una sesion suave los dias dificiles, no para predecir fertilidad.
CREATE TABLE mwas_ciclo (
    id          UUID PRIMARY KEY,
    usuario_id  BIGINT      NOT NULL,
    fecha       DATE        NOT NULL,
    regla       INTEGER     NOT NULL CHECK (regla BETWEEN 0 AND 3),
    sintomas    JSONB       NOT NULL DEFAULT '[]'::jsonb,
    energia     INTEGER     CHECK (energia BETWEEN 1 AND 5),
    creation    TIMESTAMPTZ NOT NULL,
    UNIQUE (usuario_id, fecha)
);
