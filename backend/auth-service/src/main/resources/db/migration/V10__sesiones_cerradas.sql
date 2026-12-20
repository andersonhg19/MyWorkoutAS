-- Cerrar sesion de verdad: cada inicio de sesion lleva un identificador ("sid") que se conserva al renovar.
-- Los que estan aqui ya no valen, aunque al token le quede vida. Se limpia sola al cerrar otras.
CREATE TABLE mwas_auth_sesion_cerrada (
    sid     VARCHAR(36) PRIMARY KEY,
    cerrada TIMESTAMP   NOT NULL
);
CREATE INDEX idx_sesion_cerrada_fecha ON mwas_auth_sesion_cerrada (cerrada);
