-- Pasos estimados por cadencia y segundos a 3 MET o mas: lo que cuenta para minutos activos.
-- NULL en los entrenos viejos: ahi se usan los segundos de siempre.
ALTER TABLE mwas_sesion
    ADD COLUMN pasos            INTEGER CHECK (pasos >= 0),
    ADD COLUMN segundos_activos INTEGER CHECK (segundos_activos >= 0);

-- La meta semanal ahora puede elegirla la persona: hasta 420 min (OMS 150-300 y mas para bajar de peso).
ALTER TABLE mwas_meta DROP CONSTRAINT mwas_meta_minutos_check;
ALTER TABLE mwas_meta ADD CONSTRAINT mwas_meta_minutos_check CHECK (minutos BETWEEN 20 AND 420);
