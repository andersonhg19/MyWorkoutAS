package com.myworkoutas.entreno;

import com.auth0.jwt.JWT;
import com.auth0.jwt.algorithms.Algorithm;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.myworkoutas.entreno.aviso.Cartero;
import com.myworkoutas.entreno.cuenta.CuentaEnAuth;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.DockerClientFactory;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

/**
 * PostgreSQL de verdad para las pruebas de integracion: el esquema usa JSONB y las migraciones de Flyway
 * reales, con ddl-auto=validate. Un contenedor y un contexto por JVM; cada prueba empieza con las tablas
 * vacias y el reloj en {@link RelojDePrueba#INICIO}. Sin Docker quedan en "skipped".
 */
@Testcontainers(disabledWithoutDocker = true)
@SpringBootTest
@AutoConfigureMockMvc
@Import(RelojDePrueba.Config.class)
public abstract class PostgresDeVerdad {

    public static final String SECRETO = "clave-solo-de-pruebas-con-mas-de-32-caracteres";
    public static final long ANA = 1L;
    public static final long BETO = 2L;

    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:14");

    static {
        if (DockerClientFactory.instance().isDockerAvailable()) {
            POSTGRES.start();
        }
    }

    @Autowired protected MockMvc mvc;
    @Autowired protected JdbcTemplate jdbc;
    @Autowired protected ObjectMapper json;
    @Autowired protected RelojDePrueba reloj;
    /** Las pruebas nunca mandan avisos de verdad. */
    @MockitoBean protected Cartero cartero;
    @MockitoBean protected CuentaEnAuth auth;

    @BeforeEach
    protected void limpiarTodo() {
        jdbc.execute("TRUNCATE mwas_meta_dia, mwas_medalla, mwas_protector, mwas_perfil, mwas_hogar, mwas_sesion, mwas_meta, mwas_pausa, mwas_canal, "
                + "mwas_recordatorio, mwas_medida, mwas_foto, mwas_ayuno, mwas_ciclo, mwas_comida, mwas_horario_ayuno CASCADE");
        reloj.reiniciar();
    }

    public static String token(long usuario) {
        return JWT.create().withSubject("u" + usuario + "@myworkoutas.local")
                .withClaim("userId", usuario)
                .withArrayClaim("roles", new String[]{"USER"})
                .withExpiresAt(new Date(System.currentTimeMillis() + 3_600_000))
                .sign(Algorithm.HMAC256(SECRETO));
    }

    protected JsonNode pedir(long usuario, String ruta, Object cuerpo) throws Exception {
        var req = post("/myworkoutas" + ruta).contextPath("/myworkoutas")
                .header("Authorization", "Bearer " + token(usuario))
                .contentType(MediaType.APPLICATION_JSON);
        if (cuerpo != null) {
            req.content(cuerpo instanceof String s ? s : json.writeValueAsString(cuerpo));
        }
        return json.readTree(mvc.perform(req).andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8));
    }

    /** El objeto de una respuesta buena: si no lo es, falla con el mensaje del servidor. */
    protected JsonNode bien(long usuario, String ruta, Object cuerpo) throws Exception {
        JsonNode r = pedir(usuario, ruta, cuerpo);
        if (!r.path("correct").asBoolean()) throw new AssertionError(ruta + " -> " + r);
        return r.get("object");
    }

    protected int error(long usuario, String ruta, Object cuerpo) throws Exception {
        JsonNode r = pedir(usuario, ruta, cuerpo);
        if (r.path("correct").asBoolean()) throw new AssertionError(ruta + " salio bien: " + r);
        return r.path("errorCode").asInt();
    }

    protected ObjectNode perfil(String nombre, int dias) {
        ObjectNode p = json.createObjectNode().put("nombre", nombre).put("nacimiento", 1990).put("sexo", "X")
                .put("pesoKg", 70.5).put("alturaCm", 170).put("velMax", 9).put("inclMax", 10)
                .put("diasSemana", dias).put("enTabla", true);
        p.putObject("entreno").put("nivel", "poco");
        return p;
    }

    protected ObjectNode entreno(String inicio, int minutos) {
        Instant t = Instant.parse(inicio);
        ObjectNode s = json.createObjectNode().put("id", UUID.randomUUID().toString()).put("inicio", inicio)
                .put("fin", t.plus(Duration.ofMinutes(minutos)).toString()).put("segundos", minutos * 60)
                .put("distanciaM", minutos * 80).put("desnivelM", 10).put("kcal", minutos * 5)
                .put("nombre", "Entreno libre").put("manual", false);
        s.putArray("muestras").addObject().put("s", 5).put("v", 4.5).put("i", 1).putNull("p");
        return s;
    }

    /** Un entreno ese dia a las 18:00 de Bogota; el reloj queda justo despues. */
    protected JsonNode entrenar(long usuario, String dia, int minutos) throws Exception {
        String inicio = dia + "T23:00:00Z";
        reloj.ir(Instant.parse(inicio).plus(Duration.ofMinutes(minutos)).toString());
        return bien(usuario, "/v1/sesion/save", entreno(inicio, minutos));
    }
}
