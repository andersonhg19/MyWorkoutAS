INSERT INTO mwas_lan_clave (clave) VALUES ('cinta.andando'), ('hoy.vencida');

INSERT INTO mwas_lan_etiqueta (clave_id, idioma, texto, updated_at)
SELECT c.id, 'en', t.texto, CURRENT_TIMESTAMP
FROM mwas_lan_clave c
JOIN (VALUES
    ('cinta.andando', 'The belt is moving'),
    ('hoy.vencida', 'Your session expired. Sign in again to save to your account.')
) AS t (clave, texto) ON t.clave = c.clave;
