-- Esquema de entreno-service. El usuario es el id de auth-service (otra base): aqui no hay clave ajena hacia el.
-- Racha, puntos, tabla y reto NO se guardan: se calculan siempre desde los entrenos, las metas y las pausas,
-- asi una correccion (entreno tardio, pausa con fecha atras) se refleja sola.

CREATE TABLE mwas_hogar (
    id         UUID PRIMARY KEY,
    nombre     VARCHAR(60)  NOT NULL,
    zona       VARCHAR(60)  NOT NULL,
    codigo     VARCHAR(12)  NOT NULL UNIQUE,
    creation   TIMESTAMPTZ  NOT NULL
);

CREATE TABLE mwas_perfil (
    usuario_id   BIGINT PRIMARY KEY,
    hogar_id     UUID REFERENCES mwas_hogar (id) ON DELETE SET NULL,
    nombre       VARCHAR(60)  NOT NULL,
    nacimiento   INT          NOT NULL CHECK (nacimiento BETWEEN 1900 AND 2100),
    sexo         CHAR(1)      NOT NULL CHECK (sexo IN ('M', 'F', 'X')),
    peso_kg      NUMERIC(5,1) NOT NULL CHECK (peso_kg BETWEEN 25 AND 300),
    altura_cm    INT          NOT NULL CHECK (altura_cm BETWEEN 100 AND 250),
    vel_max      NUMERIC(4,1) NOT NULL CHECK (vel_max BETWEEN 1 AND 25),
    incl_max     NUMERIC(4,1) NOT NULL CHECK (incl_max BETWEEN 0 AND 25),
    dias_semana  INT          NOT NULL CHECK (dias_semana BETWEEN 2 AND 5),
    en_tabla     BOOLEAN      NOT NULL,
    -- Lo que solo usa el motor de planes de la web (nivel, objetivo, cribado, plan en curso).
    entreno      JSONB        NOT NULL,
    plan         JSONB,
    llegada      DATE         NOT NULL,
    creation     TIMESTAMPTZ  NOT NULL,
    last_update  TIMESTAMPTZ  NOT NULL
);
CREATE INDEX ix_perfil_hogar ON mwas_perfil (hogar_id);

CREATE TABLE mwas_sesion (
    -- Lo genera el dispositivo: reenviar el mismo entreno no lo duplica.
    id           UUID PRIMARY KEY,
    usuario_id   BIGINT       NOT NULL,
    inicio       TIMESTAMPTZ  NOT NULL,
    fin          TIMESTAMPTZ  NOT NULL,
    -- Dia en que EMPEZO, en la zona de la casa, ya calculado: cambiar de zona no mueve el pasado.
    dia_local    DATE         NOT NULL,
    segundos     INT          NOT NULL CHECK (segundos BETWEEN 0 AND 43200),
    distancia_m  INT          NOT NULL CHECK (distancia_m >= 0),
    desnivel_m   INT          NOT NULL,
    kcal         INT          NOT NULL CHECK (kcal >= 0),
    pulso_medio  INT,
    pulso_max    INT,
    nombre       VARCHAR(120) NOT NULL,
    plan_ref     VARCHAR(60),
    manual       BOOLEAN      NOT NULL,
    sensacion    VARCHAR(12)  CHECK (sensacion IN ('bien', 'cansancio', 'dolor')),
    muestras     JSONB        NOT NULL,
    active       BOOLEAN      NOT NULL,
    creation     TIMESTAMPTZ  NOT NULL,
    last_update  TIMESTAMPTZ  NOT NULL,
    CHECK (fin >= inicio)
);
CREATE INDEX ix_sesion_usuario ON mwas_sesion (usuario_id, inicio DESC) WHERE active;

CREATE TABLE mwas_meta (
    usuario_id    BIGINT NOT NULL,
    vigente_desde DATE   NOT NULL CHECK (EXTRACT(ISODOW FROM vigente_desde) = 1),
    dias          INT    NOT NULL CHECK (dias BETWEEN 2 AND 5),
    minutos       INT    NOT NULL CHECK (minutos BETWEEN 20 AND 200),
    PRIMARY KEY (usuario_id, vigente_desde)
);

CREATE TABLE mwas_pausa (
    id         UUID PRIMARY KEY,
    usuario_id BIGINT      NOT NULL,
    desde      DATE        NOT NULL,
    hasta      DATE        NOT NULL,
    motivo     VARCHAR(20),
    creation   TIMESTAMPTZ NOT NULL,
    CHECK (hasta >= desde)
);
CREATE INDEX ix_pausa_usuario ON mwas_pausa (usuario_id);

-- Canal de avisos de una persona (ntfy). El tema es una contrasena: nadie mas lo ve.
CREATE TABLE mwas_canal (
    usuario_id       BIGINT PRIMARY KEY,
    tema             VARCHAR(60)  NOT NULL UNIQUE,
    token_hash       VARCHAR(64)  NOT NULL UNIQUE,
    ultimo_aviso     TIMESTAMPTZ,
    ultimo_arranque  TIMESTAMPTZ,
    creation         TIMESTAMPTZ  NOT NULL
);

CREATE TABLE mwas_recordatorio (
    usuario_id    BIGINT PRIMARY KEY,
    activo        BOOLEAN      NOT NULL,
    dias          VARCHAR(20)  NOT NULL,
    hora          TIME         NOT NULL,
    que           VARCHAR(80)  NOT NULL,
    plan_b        VARCHAR(80)  NOT NULL,
    sin_respuesta INT          NOT NULL,
    ultimo_envio  DATE
);
