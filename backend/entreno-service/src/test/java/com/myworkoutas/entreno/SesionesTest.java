package com.myworkoutas.entreno;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

@DisplayName("Entrenos: se guardan una vez y solo los ve su dueno")
class SesionesTest extends PostgresDeVerdad {

    @BeforeEach
    void perfiles() throws Exception {
        bien(ANA, "/v1/perfil/save", perfil("Ana", 3));
        bien(BETO, "/v1/perfil/save", perfil("Beto", 3));
    }

    @Test
    @DisplayName("reenviar el mismo entreno no lo duplica; el historial viene sin muestras y el detalle con ellas")
    void idempotente() throws Exception {
        var s = entreno("2026-03-02T12:00:00Z", 30);
        bien(ANA, "/v1/sesion/save", s);
        bien(ANA, "/v1/sesion/save", s);

        JsonNode h = bien(ANA, "/v1/sesion/all", Map.of("page", 0, "size", 20));
        assertThat(h.get("totalElements").asInt()).isEqualTo(1);
        assertThat(h.at("/content/0/muestras").isNull()).isTrue();
        JsonNode d = bien(ANA, "/v1/sesion/get/" + s.get("id").asText(), null);
        assertThat(d.at("/muestras/0/v").asDouble()).isEqualTo(4.5);
        assertThat(d.get("dia").asText()).isEqualTo("2026-03-02");
    }

    @Test
    @DisplayName("un entreno subido a medias crece al terminar; el viejo no lo encoge y uno borrado no revive")
    void crece() throws Exception {
        var corto = entreno("2026-03-02T12:00:00Z", 10);
        corto.put("manual", false);
        var largo = entreno("2026-03-02T12:00:00Z", 30);
        largo.put("manual", false);
        largo.set("id", corto.get("id"));
        String id = corto.get("id").asText();
        int antes = bien(ANA, "/v1/sesion/save", corto).get("segundos").asInt();
        int despues = bien(ANA, "/v1/sesion/save", largo).get("segundos").asInt();
        assertThat(despues).isGreaterThan(antes);
        assertThat(bien(ANA, "/v1/sesion/save", corto).get("segundos").asInt()).isEqualTo(despues);

        bien(ANA, "/v1/sesion/delete/" + id, null);
        var masLargo = entreno("2026-03-02T12:00:00Z", 40);
        masLargo.put("manual", false);
        masLargo.put("id", id);
        bien(ANA, "/v1/sesion/save", masLargo);
        assertThat(error(ANA, "/v1/sesion/get/" + id, null)).isEqualTo(102);
    }

    @Test
    @DisplayName("Beto no ve, no cambia, no borra ni pisa el entreno de Ana")
    void aislamiento() throws Exception {
        var s = entreno("2026-03-02T12:00:00Z", 30);
        String id = s.get("id").asText();
        bien(ANA, "/v1/sesion/save", s);

        assertThat(error(BETO, "/v1/sesion/get/" + id, null)).isEqualTo(102);
        assertThat(error(BETO, "/v1/sesion/sensacion/" + id, Map.of("sensacion", "bien"))).isEqualTo(102);
        assertThat(error(BETO, "/v1/sesion/delete/" + id, null)).isEqualTo(102);
        assertThat(error(BETO, "/v1/sesion/save", s)).isEqualTo(102);
        assertThat(bien(BETO, "/v1/sesion/all", Map.of("page", 0, "size", 20)).get("totalElements").asInt()).isZero();
    }

    @Test
    @DisplayName("sensacion y borrado; borrado dos veces es 102")
    void sensacionYBorrado() throws Exception {
        String id = entrenar(ANA, "2026-03-03", 20).get("id").asText();
        assertThat(bien(ANA, "/v1/sesion/sensacion/" + id, Map.of("sensacion", "dolor")).get("sensacion").asText())
                .isEqualTo("dolor");
        assertThat(bien(ANA, "/v1/sesion/sensacion/" + id, Map.of("sensacion", "facil")).get("sensacion").asText())
                .isEqualTo("facil");
        assertThat(error(ANA, "/v1/sesion/sensacion/" + id, Map.of("sensacion", "genial"))).isEqualTo(120);
        bien(ANA, "/v1/sesion/delete/" + id, null);
        assertThat(error(ANA, "/v1/sesion/delete/" + id, null)).isEqualTo(102);
        assertThat(error(ANA, "/v1/sesion/get/no-es-uuid", null)).isEqualTo(120);
    }

    @Test
    @DisplayName("fechas: ni del futuro, ni de hace meses, ni al reves; y no se anda mas de lo que paso")
    void fechas() throws Exception {
        assertThat(error(ANA, "/v1/sesion/save", entreno("2026-03-02T14:00:00Z", 30))).isEqualTo(121);
        assertThat(error(ANA, "/v1/sesion/save", entreno("2026-01-02T14:00:00Z", 30))).isEqualTo(120);
        assertThat(error(ANA, "/v1/sesion/save",
                entreno("2026-03-02T12:00:00Z", 30).put("fin", "2026-03-02T11:00:00Z"))).isEqualTo(120);
        assertThat(bien(ANA, "/v1/sesion/save", entreno("2026-03-02T12:00:00Z", 30).put("segundos", 40000))
                .get("segundos").asInt()).isEqualTo(1860);
    }

    @Test
    @DisplayName("un entreno de medianoche es del dia en que empezo, en hora de la casa")
    void medianoche() throws Exception {
        reloj.ir("2026-03-09T06:00:00Z");
        /* Domingo 23:50 en Bogota. */
        assertThat(bien(ANA, "/v1/sesion/save", entreno("2026-03-09T04:50:00Z", 30)).get("dia").asText())
                .isEqualTo("2026-03-08");
    }

    @Test
    @DisplayName("sin perfil no hay donde guardar")
    void sinPerfil() throws Exception {
        assertThat(error(99, "/v1/sesion/save", entreno("2026-03-02T12:00:00Z", 30))).isEqualTo(102);
    }
}
