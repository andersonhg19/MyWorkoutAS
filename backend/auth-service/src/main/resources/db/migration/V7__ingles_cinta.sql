INSERT INTO mwas_lan_clave (clave) VALUES ('cinta.todos');

INSERT INTO mwas_lan_etiqueta (clave_id, idioma, texto, updated_at)
SELECT c.id, 'en', 'Not listed? Show all devices', CURRENT_TIMESTAMP
FROM mwas_lan_clave c WHERE c.clave = 'cinta.todos';

INSERT INTO mwas_lan_clave (clave) VALUES ('coco.lista'), ('coco.hola');

INSERT INTO mwas_lan_etiqueta (clave_id, idioma, texto, updated_at)
SELECT c.id, 'en', t.texto, CURRENT_TIMESTAMP
FROM mwas_lan_clave c
JOIN (VALUES
    ('coco.lista', 'The treadmill is ready! Pick your workout and let''s go.'),
    ('coco.hola', 'I am Coco. Connect the treadmill and we will train together.')
) AS t (clave, texto) ON t.clave = c.clave;
