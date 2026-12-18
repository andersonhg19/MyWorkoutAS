-- Marcas de comida: solo control. Nunca empiezan ni terminan un ayuno por si solas.
CREATE TABLE mwas_comida (
    id          UUID PRIMARY KEY,
    usuario_id  BIGINT       NOT NULL,
    momento     TIMESTAMPTZ  NOT NULL,
    tipo        VARCHAR(12)  NOT NULL CHECK (tipo IN ('comida', 'snack', 'bebida', 'sin_calorias')),
    nota        VARCHAR(140),
    creation    TIMESTAMPTZ  NOT NULL
);
CREATE INDEX mwas_comida_usuario_momento ON mwas_comida (usuario_id, momento DESC);

-- Horario habitual de ayuno: el protocolo elegido y a que hora suele empezar (hora local, HH:MM). Uno por persona.
CREATE TABLE mwas_horario_ayuno (
    usuario_id    BIGINT        PRIMARY KEY,
    protocolo     VARCHAR(10)   NOT NULL CHECK (protocolo IN ('12:12', '14:10', '16:8', '18:6', '20:4', '23:1')),
    meta_horas    NUMERIC(4, 1) NOT NULL CHECK (meta_horas BETWEEN 10 AND 23),
    inicio_local  VARCHAR(5)    NOT NULL CHECK (inicio_local ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
    actualizado   TIMESTAMPTZ   NOT NULL
);
