UPDATE mwas_lan_etiqueta SET texto = 'Lose weight', updated_at = CURRENT_TIMESTAMP
WHERE idioma = 'en' AND clave_id = (SELECT id FROM mwas_lan_clave WHERE clave = 'objetivo.peso');

INSERT INTO mwas_lan_clave (clave) VALUES ('datos.salud_opcional'), ('datos.salud_opcional_nota'), ('datos.salud_responder');

INSERT INTO mwas_lan_etiqueta (clave_id, idioma, texto, updated_at)
SELECT c.id, 'en', t.texto, CURRENT_TIMESTAMP
FROM mwas_lan_clave c
JOIN (VALUES
    ('datos.salud_opcional', 'Health (optional)'),
    ('datos.salud_opcional_nota', 'We assume you have no condition. If you do, answer them and the plan adapts.'),
    ('datos.salud_responder', 'Answer health questions')
) AS t (clave, texto) ON t.clave = c.clave;
