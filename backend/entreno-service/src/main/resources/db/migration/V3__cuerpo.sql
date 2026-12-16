-- Peso y medidas por dia, y fotos de progreso. Solo las ve su dueno: nunca salen en la casa.
CREATE TABLE mwas_medida (
    id             UUID PRIMARY KEY,
    usuario_id     BIGINT        NOT NULL,
    fecha          DATE          NOT NULL,
    peso_kg        NUMERIC(5, 1) CHECK (peso_kg BETWEEN 20 AND 400),
    cuello_cm      NUMERIC(5, 1) CHECK (cuello_cm BETWEEN 10 AND 300),
    pecho_cm       NUMERIC(5, 1) CHECK (pecho_cm BETWEEN 10 AND 300),
    cintura_cm     NUMERIC(5, 1) CHECK (cintura_cm BETWEEN 10 AND 300),
    cadera_cm      NUMERIC(5, 1) CHECK (cadera_cm BETWEEN 10 AND 300),
    brazo_cm       NUMERIC(5, 1) CHECK (brazo_cm BETWEEN 10 AND 300),
    muslo_cm       NUMERIC(5, 1) CHECK (muslo_cm BETWEEN 10 AND 300),
    pantorrilla_cm NUMERIC(5, 1) CHECK (pantorrilla_cm BETWEEN 10 AND 300),
    creation       TIMESTAMPTZ   NOT NULL,
    UNIQUE (usuario_id, fecha)
);

CREATE TABLE mwas_foto (
    id         UUID PRIMARY KEY,
    usuario_id BIGINT      NOT NULL,
    fecha      DATE        NOT NULL,
    pose       VARCHAR(10) NOT NULL CHECK (pose IN ('frente', 'lado', 'espalda')),
    tipo       VARCHAR(20) NOT NULL CHECK (tipo IN ('image/jpeg', 'image/webp', 'image/png')),
    datos      BYTEA       NOT NULL,
    creation   TIMESTAMPTZ NOT NULL
);
CREATE INDEX ix_foto_usuario ON mwas_foto (usuario_id, fecha);

-- El reloj avisa que termino: la web abierta para la cinta.
ALTER TABLE mwas_canal ADD COLUMN ultimo_fin TIMESTAMPTZ;
