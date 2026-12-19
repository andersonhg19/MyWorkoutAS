package com.myworkoutas.entreno;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.HashMap;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

/** Los escenarios de documentación/ayuno-comidas.md. El reloj empieza en 2026-03-02T13:00:00Z. */
@DisplayName("Voy a comer y Terminé de comer")
class AyunoComidasTest extends PostgresDeVerdad {

    private static Map<String, Object> comer(String momento, String empezo) {
        Map<String, Object> m = new HashMap<>();
        m.put("momento", momento);
        m.put("empezo", empezo);
        return m;
    }

    private static Map<String, Object> tramo(String inicio, String fin) {
        Map<String, Object> m = new HashMap<>();
        m.put("inicio", inicio);
        m.put("fin", fin);
        return m;
    }

    private static Map<String, Object> ayuno(String inicio) {
        return Map.of("protocolo", "16:8", "metaHoras", 16, "inicio", inicio);
    }

    @Test
    @DisplayName("1-2: voy a comer corta el ayuno; terminé cierra la comida y empieza uno automatico")
    void cicloNormal() throws Exception {
        bien(ANA, "/v1/ayuno/empezar", ayuno("2026-03-01T21:00:00Z"));
        JsonNode m = bien(ANA, "/v1/ayuno/comer/empezar", null);
        assertThat(m.get("activo").isNull()).isTrue();
        assertThat(m.get("historial").get(0).get("fin").asText()).isEqualTo("2026-03-02T13:00:00Z");
        assertThat(m.get("comidas").get(0).get("fin").isNull()).as("comiendo").isTrue();
        assertThat(error(ANA, "/v1/ayuno/comer/empezar", null)).as("7: ya come").isEqualTo(101);
        assertThat(error(ANA, "/v1/ayuno/empezar", ayuno("2026-03-02T12:59:00Z"))).as("16").isEqualTo(101);

        reloj.ir("2026-03-02T13:40:00Z");
        m = bien(ANA, "/v1/ayuno/comer/terminar", null);
        assertThat(m.get("comidas").get(0).get("fin").asText()).isEqualTo("2026-03-02T13:40:00Z");
        assertThat(m.get("activo").get("inicio").asText()).isEqualTo("2026-03-02T13:40:00Z");
        assertThat(m.get("activo").get("automatico").asBoolean()).isTrue();
        assertThat(m.get("activo").get("metaHoras").asInt()).as("la del ultimo ayuno").isEqualTo(16);
        assertThat(bien(BETO, "/v1/ayuno/mio", null).get("comidas")).isEmpty();
    }

    @Test
    @DisplayName("3: sin Terminé, a las 2 h se cierra sola a la hora 1 y el ayuno cuenta desde ahi")
    void cierraSola() throws Exception {
        bien(ANA, "/v1/ayuno/comer/empezar", null);
        reloj.ir("2026-03-02T14:59:00Z");
        assertThat(bien(ANA, "/v1/ayuno/mio", null).get("comidas").get(0).get("fin").isNull()).isTrue();
        reloj.ir("2026-03-02T15:01:00Z");
        JsonNode m = bien(ANA, "/v1/ayuno/mio", null);
        JsonNode c = m.get("comidas").get(0);
        assertThat(c.get("fin").asText()).isEqualTo("2026-03-02T14:00:00Z");
        assertThat(c.get("finAuto").asBoolean()).isTrue();
        assertThat(m.get("activo").get("inicio").asText()).isEqualTo("2026-03-02T14:00:00Z");
    }

    @Test
    @DisplayName("4-5: Terminé sin Voy a comer: con o sin hora de inicio")
    void soloTermine() throws Exception {
        JsonNode m = bien(ANA, "/v1/ayuno/comer/terminar", null);
        assertThat(m.get("comidas").get(0).get("sinInicio").asBoolean()).isTrue();
        assertThat(m.get("activo").get("inicio").asText()).isEqualTo("2026-03-02T13:00:00Z");

        reloj.ir("2026-03-03T08:00:00Z");
        m = bien(ANA, "/v1/ayuno/comer/terminar", comer(null, "2026-03-03T07:30:00Z"));
        assertThat(m.get("historial").get(0).get("fin").asText()).as("el ayuno acaba al empezar a comer")
                .isEqualTo("2026-03-03T07:30:00Z");
        assertThat(m.get("activo").get("inicio").asText()).isEqualTo("2026-03-03T08:00:00Z");
        assertThat(error(ANA, "/v1/ayuno/comer/terminar", comer(null, "2026-03-03T09:00:00Z")))
                .as("14: empezo despues de terminar").isEqualTo(120);
        assertThat(error(ANA, "/v1/ayuno/comer/terminar", comer("2026-03-03T09:00:00Z", null))).as("futuro")
                .isEqualTo(120);
    }

    @Test
    @DisplayName("8: pausas cortas dentro de la ventana no ensucian el historial; el ayuno largo si")
    void ventana() throws Exception {
        bien(ANA, "/v1/ayuno/comer/empezar", null);
        reloj.ir("2026-03-02T13:30:00Z");
        bien(ANA, "/v1/ayuno/comer/terminar", null);
        reloj.ir("2026-03-02T17:00:00Z");
        JsonNode m = bien(ANA, "/v1/ayuno/comer/empezar", null);
        assertThat(m.get("historial")).as("3.5 h < mitad de 16 h: pausa").isEmpty();
        reloj.ir("2026-03-02T17:30:00Z");
        bien(ANA, "/v1/ayuno/comer/terminar", null);
        reloj.ir("2026-03-03T10:00:00Z");
        m = bien(ANA, "/v1/ayuno/comer/empezar", null);
        assertThat(m.get("historial")).hasSize(1);
        assertThat(m.get("historial").get(0).get("inicio").asText()).isEqualTo("2026-03-02T17:30:00Z");
        assertThat(m.get("comidas")).hasSize(3);
    }

    @Test
    @DisplayName("9-10: me equivoqué y deshacer devuelven todo como estaba")
    void deshacer() throws Exception {
        bien(ANA, "/v1/ayuno/empezar", ayuno("2026-03-01T21:00:00Z"));
        bien(ANA, "/v1/ayuno/comer/empezar", null);
        JsonNode m = bien(ANA, "/v1/ayuno/comer/deshacer", null);
        assertThat(m.get("comidas")).isEmpty();
        assertThat(m.get("activo").get("inicio").asText()).isEqualTo("2026-03-01T21:00:00Z");
        assertThat(m.get("historial")).isEmpty();

        bien(ANA, "/v1/ayuno/comer/empezar", null);
        reloj.ir("2026-03-02T13:30:00Z");
        bien(ANA, "/v1/ayuno/comer/terminar", null);
        m = bien(ANA, "/v1/ayuno/comer/deshacer", null);
        assertThat(m.get("activo").isNull()).isTrue();
        assertThat(m.get("comidas").get(0).get("fin").isNull()).as("comiendo otra vez").isTrue();
        bien(ANA, "/v1/ayuno/comer/terminar", null);

        reloj.ir("2026-03-02T16:00:00Z");
        assertThat(error(ANA, "/v1/ayuno/comer/deshacer", null)).as("ya paso mucho").isEqualTo(102);
        assertThat(error(BETO, "/v1/ayuno/comer/deshacer", null)).isEqualTo(102);
    }

    @Test
    @DisplayName("10b: deshacer un Terminé sin Voy a comer borra la comida y el ayuno vuelve")
    void deshacerSoloTermine() throws Exception {
        bien(ANA, "/v1/ayuno/empezar", ayuno("2026-03-01T21:00:00Z"));
        bien(ANA, "/v1/ayuno/comer/terminar", null);
        JsonNode m = bien(ANA, "/v1/ayuno/comer/deshacer", null);
        assertThat(m.get("comidas")).isEmpty();
        assertThat(m.get("activo").get("inicio").asText()).isEqualTo("2026-03-01T21:00:00Z");
        assertThat(m.get("activo").get("fin").isNull()).isTrue();
        assertThat(m.get("historial")).isEmpty();
    }

    @Test
    @DisplayName("11: corregir la ultima comida mueve el ayuno de antes y el de despues")
    void editar() throws Exception {
        bien(ANA, "/v1/ayuno/empezar", ayuno("2026-03-01T21:00:00Z"));
        bien(ANA, "/v1/ayuno/comer/empezar", comer("2026-03-02T12:00:00Z", null));
        JsonNode m = bien(ANA, "/v1/ayuno/comer/terminar", comer("2026-03-02T12:20:00Z", null));
        String id = m.get("comidas").get(0).get("id").asText();
        m = bien(ANA, "/v1/ayuno/comida/editar/" + id, tramo("2026-03-02T12:10:00Z", "2026-03-02T12:45:00Z"));
        assertThat(m.get("historial").get(0).get("fin").asText()).isEqualTo("2026-03-02T12:10:00Z");
        assertThat(m.get("activo").get("inicio").asText()).isEqualTo("2026-03-02T12:45:00Z");
        assertThat(error(ANA, "/v1/ayuno/comida/editar/" + id, tramo("2026-03-02T12:50:00Z", "2026-03-02T12:40:00Z")))
                .as("fin antes del inicio").isEqualTo(120);
        assertThat(error(BETO, "/v1/ayuno/comida/editar/" + id, tramo("2026-03-02T12:10:00Z", "2026-03-02T12:45:00Z")))
                .isEqualTo(102);
    }

    @Test
    @DisplayName("12: una comida olvidada corta el ayuno en marcha; dentro de uno guardado se rechaza")
    void olvidada() throws Exception {
        bien(ANA, "/v1/ayuno/olvidado", Map.of("protocolo", "16:8", "metaHoras", 16,
                "inicio", "2026-02-28T20:00:00Z", "fin", "2026-03-01T12:00:00Z"));
        assertThat(error(ANA, "/v1/ayuno/comida/pasada", tramo("2026-03-01T08:00:00Z", "2026-03-01T08:30:00Z")))
                .as("dentro de un ayuno guardado").isEqualTo(120);
        bien(ANA, "/v1/ayuno/empezar", ayuno("2026-03-01T22:00:00Z"));
        JsonNode m = bien(ANA, "/v1/ayuno/comida/pasada", tramo("2026-03-02T10:00:00Z", "2026-03-02T10:30:00Z"));
        assertThat(m.get("historial").get(0).get("fin").asText()).isEqualTo("2026-03-02T10:00:00Z");
        assertThat(m.get("activo").get("inicio").asText()).isEqualTo("2026-03-02T10:30:00Z");
        assertThat(error(ANA, "/v1/ayuno/comida/pasada", tramo("2026-03-02T10:15:00Z", "2026-03-02T10:20:00Z")))
                .as("se cruza con otra comida").isEqualTo(120);
        bien(ANA, "/v1/ayuno/comida/pasada", tramo("2026-02-28T10:00:00Z", "2026-02-28T10:30:00Z"));
        assertThat(error(ANA, "/v1/ayuno/olvidado", Map.of("protocolo", "16:8", "metaHoras", 16,
                "inicio", "2026-02-28T05:00:00Z", "fin", "2026-02-28T15:00:00Z"))).as("con comidas encima")
                .isEqualTo(120);
        bien(ANA, "/v1/ayuno/olvidado", Map.of("protocolo", "16:8", "metaHoras", 16,
                "inicio", "2026-03-01T12:30:00Z", "fin", "2026-03-01T21:00:00Z"));
    }

    @Test
    @DisplayName("13-17: sin calorias no corta; borrar la abierta es me equivoqué; borrar una cerrada deja el ayuno")
    void otros() throws Exception {
        bien(ANA, "/v1/ayuno/empezar", ayuno("2026-03-01T21:00:00Z"));
        bien(ANA, "/v1/ayuno/comida/crear", Map.of("tipo", "sin_calorias"));
        assertThat(bien(ANA, "/v1/ayuno/mio", null).get("activo").isNull()).isFalse();

        JsonNode m = bien(ANA, "/v1/ayuno/comer/empezar", null);
        String abierta = null;
        for (JsonNode c : m.get("comidas")) {
            if (c.get("fin").isNull()) {
                abierta = c.get("id").asText();
            }
        }
        assertThat(abierta).as("la que se esta comiendo").isNotNull();
        bien(ANA, "/v1/ayuno/comida/delete/" + abierta, null);
        m = bien(ANA, "/v1/ayuno/mio", null);
        assertThat(m.get("activo").get("inicio").asText()).isEqualTo("2026-03-01T21:00:00Z");

        bien(ANA, "/v1/ayuno/comer/terminar", null);
        m = bien(ANA, "/v1/ayuno/mio", null);
        String cerrada = null;
        for (JsonNode c : m.get("comidas")) {
            if (!"sin_calorias".equals(c.get("tipo").asText())) {
                cerrada = c.get("id").asText();
            }
        }
        bien(ANA, "/v1/ayuno/comida/delete/" + cerrada, null);
        assertThat(bien(ANA, "/v1/ayuno/mio", null).get("activo").get("automatico").asBoolean()).isTrue();
    }

    @Test
    @DisplayName("13: horas imposibles se rechazan sin tocar nada")
    void bordes() throws Exception {
        bien(ANA, "/v1/ayuno/empezar", ayuno("2026-03-02T05:00:00Z"));
        assertThat(error(ANA, "/v1/ayuno/comer/empezar", comer("2026-03-02T04:00:00Z", null)))
                .as("antes de empezar el ayuno").isEqualTo(120);
        assertThat(error(ANA, "/v1/ayuno/comer/empezar", comer("2026-03-02T14:00:00Z", null)))
                .as("en el futuro").isEqualTo(120);
        assertThat(error(ANA, "/v1/ayuno/comer/terminar", comer(null, "2026-03-01T23:00:00Z")))
                .as("empezo hace mas de 12 h").isEqualTo(120);

        Map<String, Object> snack = comer("2026-03-02T12:00:00Z", null);
        snack.put("tipo", "snack");
        JsonNode m = bien(ANA, "/v1/ayuno/comer/empezar", snack);
        assertThat(m.get("comidas").get(0).get("tipo").asText()).isEqualTo("snack");
        String abierta = m.get("comidas").get(0).get("id").asText();
        assertThat(error(ANA, "/v1/ayuno/comida/editar/" + abierta,
                tramo("2026-03-02T11:00:00Z", "2026-03-02T11:30:00Z"))).as("abierta no se edita").isEqualTo(102);
        assertThat(error(ANA, "/v1/ayuno/comer/terminar", comer("2026-03-02T11:00:00Z", null)))
                .as("termina antes de empezar").isEqualTo(120);
        m = bien(ANA, "/v1/ayuno/comer/terminar", comer("2026-03-02T12:30:00Z", null));
        String cerrada = m.get("comidas").get(0).get("id").asText();

        assertThat(error(ANA, "/v1/ayuno/comer/empezar", comer("2026-03-02T12:10:00Z", null)))
                .as("dentro de otra comida").isEqualTo(120);
        assertThat(error(ANA, "/v1/ayuno/comer/empezar", comer("2026-03-02T09:00:00Z", null)))
                .as("dentro de un ayuno guardado").isEqualTo(120);
        assertThat(error(ANA, "/v1/ayuno/comida/editar/" + cerrada,
                tramo("2026-03-02T05:20:00Z", "2026-03-02T05:40:00Z"))).as("el ayuno de antes quedaria corto")
                .isEqualTo(120);

        assertThat(error(ANA, "/v1/ayuno/comida/pasada", tramo("2026-03-01T08:00:00Z", "2026-03-01T15:00:00Z")))
                .as("mas de 6 h").isEqualTo(120);
        assertThat(error(ANA, "/v1/ayuno/comida/pasada", tramo("2026-02-20T08:00:00Z", "2026-02-20T09:00:00Z")))
                .as("mas de 7 dias").isEqualTo(120);
        assertThat(error(ANA, "/v1/ayuno/comida/pasada", tramo("2026-03-02T12:50:00Z", "2026-03-02T13:30:00Z")))
                .as("termina en el futuro").isEqualTo(120);

        bien(ANA, "/v1/ayuno/comida/crear", Map.of("tipo", "sin_calorias"));
        m = bien(ANA, "/v1/ayuno/mio", null);
        String cafe = m.get("comidas").get(0).get("id").asText();
        m = bien(ANA, "/v1/ayuno/comida/editar/" + cafe, tramo("2026-03-02T12:45:00Z", "2026-03-02T12:45:00Z"));
        assertThat(m.get("comidas").get(0).get("momento").asText()).isEqualTo("2026-03-02T12:45:00Z");
        assertThat(m.get("activo").get("inicio").asText()).as("sin calorias no mueve el ayuno")
                .isEqualTo("2026-03-02T12:30:00Z");
    }
}
