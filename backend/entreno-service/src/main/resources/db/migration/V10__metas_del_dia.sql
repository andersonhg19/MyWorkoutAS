-- Las metas de cada dia (los anillos), desde cuando rigen: cambiarlas hoy no reescribe los dias pasados.
CREATE TABLE mwas_meta_dia (
    usuario_id  BIGINT       NOT NULL,
    desde       DATE         NOT NULL,
    minutos     INTEGER,
    kcal        INTEGER,
    pasos       INTEGER,
    km          NUMERIC(5,1),
    PRIMARY KEY (usuario_id, desde)
);
