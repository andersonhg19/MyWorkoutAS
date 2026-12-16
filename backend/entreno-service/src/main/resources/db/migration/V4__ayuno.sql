-- Ayuno intermitente: un ayuno abierto por persona (fin NULL) y su historial. Solo lo ve su dueno.
CREATE TABLE mwas_ayuno (
    id          UUID PRIMARY KEY,
    usuario_id  BIGINT        NOT NULL,
    protocolo   VARCHAR(10)   NOT NULL CHECK (protocolo IN ('12:12', '14:10', '16:8', '18:6', '20:4', '23:1', 'libre')),
    meta_horas  NUMERIC(4, 1) NOT NULL CHECK (meta_horas BETWEEN 1 AND 72),
    inicio      TIMESTAMPTZ   NOT NULL,
    fin         TIMESTAMPTZ,
    creation    TIMESTAMPTZ   NOT NULL,
    CHECK (fin IS NULL OR fin > inicio)
);
CREATE UNIQUE INDEX mwas_ayuno_uno_abierto ON mwas_ayuno (usuario_id) WHERE fin IS NULL;
CREATE INDEX mwas_ayuno_usuario_inicio ON mwas_ayuno (usuario_id, inicio DESC);
