package com.myworkoutas.entreno;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.HashMap;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

@DisplayName("Ayuno intermitente: uno abierto, sin solapes, privado")
class AyunoTest extends PostgresDeVerdad {

    private static Map<String, Object> empezar(String protocolo, Object horas, String inicio) {
        Map<String, Object> m = new HashMap<>();
        m.put("protocolo", protocolo);
        m.put("metaHoras", horas);
        m.put("inicio", inicio);
        return m;
    }

    private static Map<String, Object> hora(String h) {
        Map<String, Object> m = new HashMap<>();
        m.put("hora", h);
        return m;
    }

    @Test
    @DisplayName("empieza, no deja dos abiertos, termina y queda en el historial; el otro no lo ve")
    void ciclo() throws Exception {
        assertThat(bien(ANA, "/v1/ayuno/mio", null).get("activo").isNull()).isTrue();
        JsonNode a = bien(ANA, "/v1/ayuno/empezar", empezar("16:8", 16, "2026-03-02T01:00:00Z"));
        assertThat(a.get("protocolo").asText()).isEqualTo("16:8");
        assertThat(error(ANA, "/v1/ayuno/empezar", empezar("16:8", 16, null))).isEqualTo(101);
        assertThat(bien(BETO, "/v1/ayuno/mio", null).get("activo").isNull()).isTrue();

        bien(ANA, "/v1/ayuno/inicio", hora("2026-03-01T23:00:00Z"));
        assertThat(error(ANA, "/v1/ayuno/inicio", hora("2026-03-03T00:00:00Z"))).as("futuro").isEqualTo(120);
        assertThat(error(ANA, "/v1/ayuno/inicio", hora("2026-02-27T00:00:00Z"))).as("mas de 48 h").isEqualTo(120);
        assertThat(error(ANA, "/v1/ayuno/inicio", null)).isEqualTo(120);

        JsonNode fin = bien(ANA, "/v1/ayuno/terminar", null);
        assertThat(fin.get("fin").asText()).isEqualTo("2026-03-02T13:00:00Z");
        JsonNode mio = bien(ANA, "/v1/ayuno/mio", null);
        assertThat(mio.get("activo").isNull()).isTrue();
        assertThat(mio.get("historial")).hasSize(1);

        assertThat(error(ANA, "/v1/ayuno/empezar", empezar("14:10", 14, "2026-03-02T12:00:00Z")))
                .as("se solapa con el anterior").isEqualTo(120);
        assertThat(error(ANA, "/v1/ayuno/terminar", null)).isEqualTo(102);
        assertThat(error(ANA, "/v1/ayuno/descartar", null)).isEqualTo(102);
        assertThat(error(ANA, "/v1/ayuno/empezar", empezar("15:9", 15, null))).isEqualTo(120);
        assertThat(error(ANA, "/v1/ayuno/empezar", empezar("libre", 80, null))).isEqualTo(120);

        String id = mio.get("historial").get(0).get("id").asText();
        assertThat(error(BETO, "/v1/ayuno/delete/" + id, null)).as("ajeno").isEqualTo(102);
        bien(ANA, "/v1/ayuno/delete/" + id, null);
        assertThat(bien(ANA, "/v1/ayuno/mio", null).get("historial")).isEmpty();
    }

    @Test
    @DisplayName("menos de 1 h se descarta; fin invalido falla; descartar borra")
    void cortos() throws Exception {
        bien(ANA, "/v1/ayuno/empezar", empezar("12:12", 12, "2026-03-02T12:30:00Z"));
        assertThat(error(ANA, "/v1/ayuno/terminar", hora("2026-03-02T12:00:00Z"))).isEqualTo(120);
        assertThat(error(ANA, "/v1/ayuno/terminar", hora("2026-03-02T14:00:00Z"))).isEqualTo(120);
        assertThat(bien(ANA, "/v1/ayuno/terminar", hora("2026-03-02T13:00:00Z")).isNull()).isTrue();
        assertThat(bien(ANA, "/v1/ayuno/mio", null).get("historial")).isEmpty();

        bien(ANA, "/v1/ayuno/empezar", empezar("18:6", 18, null));
        bien(ANA, "/v1/ayuno/descartar", null);
        assertThat(bien(ANA, "/v1/ayuno/mio", null).get("activo").isNull()).isTrue();
    }

    @Test
    @DisplayName("a las 72 h se cierra solo y el fin nunca pasa de 72 h")
    void tope() throws Exception {
        bien(ANA, "/v1/ayuno/empezar", empezar("libre", 72, null));
        reloj.ir("2026-03-06T13:00:00Z");
        JsonNode mio = bien(ANA, "/v1/ayuno/mio", null);
        assertThat(mio.get("activo").isNull()).isTrue();
        assertThat(mio.get("historial").get(0).get("fin").asText()).isEqualTo("2026-03-05T13:00:00Z");

        bien(ANA, "/v1/ayuno/empezar", empezar("libre", 72, null));
        reloj.ir("2026-03-10T00:00:00Z");
        assertThat(bien(ANA, "/v1/ayuno/empezar", empezar("16:8", 16, null)).get("protocolo").asText())
                .as("cierra el viejo y deja empezar").isEqualTo("16:8");
        assertThat(bien(ANA, "/v1/ayuno/mio", null).get("historial")).hasSize(2);
    }
}
