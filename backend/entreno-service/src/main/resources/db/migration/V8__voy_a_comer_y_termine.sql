-- "Voy a comer" y "Terminé de comer": una comida tiene inicio (momento) y fin. Fin NULL = comiendo ahora.
-- Al terminar de comer empieza un ayuno automatico; al empezar a comer se corta el ayuno en marcha y se guarda
-- una foto de el (corto_*) para poder deshacer el toque. Las marcas viejas quedan cerradas en su momento.
ALTER TABLE mwas_comida
    ADD COLUMN fin              TIMESTAMPTZ,
    ADD COLUMN fin_auto         BOOLEAN     NOT NULL DEFAULT FALSE,
    ADD COLUMN sin_inicio       BOOLEAN     NOT NULL DEFAULT FALSE,
    ADD COLUMN actualizado      TIMESTAMPTZ,
    ADD COLUMN corto_ayuno_id   UUID,
    ADD COLUMN corto_inicio     TIMESTAMPTZ,
    ADD COLUMN corto_meta       NUMERIC(4, 1),
    ADD COLUMN corto_protocolo  VARCHAR(10),
    ADD COLUMN corto_automatico BOOLEAN;
UPDATE mwas_comida SET fin = momento, actualizado = creation;
ALTER TABLE mwas_comida ALTER COLUMN actualizado SET NOT NULL;
ALTER TABLE mwas_comida ADD CONSTRAINT mwas_comida_fin_despues CHECK (fin IS NULL OR fin >= momento);
CREATE UNIQUE INDEX mwas_comida_una_abierta ON mwas_comida (usuario_id) WHERE fin IS NULL;

ALTER TABLE mwas_ayuno ADD COLUMN automatico BOOLEAN NOT NULL DEFAULT FALSE;
