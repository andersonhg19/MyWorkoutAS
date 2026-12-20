-- Racha por dias: cada medalla ganada da un protector, y un protector cubre un dia en que no se entreno.
CREATE TABLE mwas_medalla (
    usuario_id  BIGINT      NOT NULL,
    medalla     VARCHAR(30) NOT NULL,
    ganada      DATE        NOT NULL,
    PRIMARY KEY (usuario_id, medalla)
);
CREATE TABLE mwas_protector (
    usuario_id  BIGINT NOT NULL,
    dia         DATE   NOT NULL,
    PRIMARY KEY (usuario_id, dia)
);
