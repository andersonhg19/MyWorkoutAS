-- Ingles de los anillos, las metas y el sonido.
-- Sin chocar con claves que ya se hayan creado desde Administrar.
CREATE TEMPORARY TABLE tmp_ingles (clave VARCHAR(120) NOT NULL, texto VARCHAR(500) NOT NULL);

INSERT INTO tmp_ingles (clave, texto) VALUES
    ('fuerza.peso_extra', 'Extra weight'),
    ('hoy.semana_sesion', 'Week {s}, session {n}'),
    ('cinta.no_conecto', 'Could not connect. Turn on Bluetooth, keep the phone close to the treadmill and try again.'),
    ('metas.de_donde', 'Where does each number come from?'),
    ('metas.tus_anillos', 'Your rings'),
    ('pruebas.la_hice_corto', 'I did it'),
    ('cinta.avisos', 'How the app alerts you'),
    ('cinta.con_voz', 'Voice and beeps'),
    ('cinta.solo_vibra', 'Vibration only'),
    ('hoy.cerrados', 'You closed your rings!'),
    ('hoy.editar_metas', 'Edit'),
    ('hoy.editar_metas_x', 'Edit my goals'),
    ('hoy.van', 'Your rings: {n} of {m}'),
    ('metas.anillos', 'Each goal is a ring. When you close them all, the day counts for your streak.'),
    ('metas.partida', 'These are to get you started. Change them whenever you like.'),
    ('racha.dia_cerrado', '{d}: rings closed'),
    ('racha.dia_parte', '{d}: {p}% of the rings'),
    ('racha.regla_anillos', 'Close your rings {n} days a week and the streak goes on: the others are rest days. If you miss one, a protector covers it. Each medal gives you one.'),
    ('racha.sin_texto_anillos', 'You earn them with medals. Today it is time to close your rings.'),
    ('sonido.dos', '2. Close YouTube completely and open it again.'),
    ('sonido.resumen', 'Three things to check'),
    ('sonido.titulo', 'Your music or YouTube does not play?'),
    ('sonido.tres', '3. Leave alerts on "Vibration only": then this app does not use sound.'),
    ('sonido.uno', '1. In your phone''s Bluetooth, check whether the treadmill is connected as audio or a speaker. If so, disconnect it there: the sound was going to it.');

INSERT INTO mwas_lan_clave (clave)
SELECT t.clave FROM tmp_ingles t
WHERE NOT EXISTS (SELECT 1 FROM mwas_lan_clave c WHERE c.clave = t.clave);

INSERT INTO mwas_lan_etiqueta (clave_id, idioma, texto, updated_at)
SELECT c.id, 'en', t.texto, CURRENT_TIMESTAMP
FROM tmp_ingles t
JOIN mwas_lan_clave c ON c.clave = t.clave
WHERE NOT EXISTS (SELECT 1 FROM mwas_lan_etiqueta e WHERE e.clave_id = c.id AND e.idioma = 'en');

DROP TABLE tmp_ingles;

-- Estos cambiaron de sentido: ahora mandan los numeros de la caminadora.
UPDATE mwas_lan_etiqueta SET texto = 'Workout minutes', updated_at = CURRENT_TIMESTAMP
WHERE idioma = 'en' AND clave_id = (SELECT id FROM mwas_lan_clave WHERE clave = 'metas.minutos');
UPDATE mwas_lan_etiqueta SET texto = 'Workout minutes', updated_at = CURRENT_TIMESTAMP
WHERE idioma = 'en' AND clave_id = (SELECT id FROM mwas_lan_clave WHERE clave = 'metas.minutos_semana');
UPDATE mwas_lan_etiqueta SET texto = 'All your workout time, the same the treadmill shows, plus the routines you confirm.', updated_at = CURRENT_TIMESTAMP
WHERE idioma = 'en' AND clave_id = (SELECT id FROM mwas_lan_clave WHERE clave = 'metas.nota_minutos');
UPDATE mwas_lan_etiqueta SET texto = 'The ones the treadmill shows. In routines and strength they are an estimate.', updated_at = CURRENT_TIMESTAMP
WHERE idioma = 'en' AND clave_id = (SELECT id FROM mwas_lan_clave WHERE clave = 'metas.nota_kcal');
UPDATE mwas_lan_etiqueta SET texto = 'The ones from the treadmill; if it does not count them, an estimate from your height. Not asked on days without the treadmill.', updated_at = CURRENT_TIMESTAMP
WHERE idioma = 'en' AND clave_id = (SELECT id FROM mwas_lan_clave WHERE clave = 'metas.nota_pasos');
UPDATE mwas_lan_etiqueta SET texto = 'The one the treadmill shows. Not asked on days without the treadmill.', updated_at = CURRENT_TIMESTAMP
WHERE idioma = 'en' AND clave_id = (SELECT id FROM mwas_lan_clave WHERE clave = 'metas.nota_km');
