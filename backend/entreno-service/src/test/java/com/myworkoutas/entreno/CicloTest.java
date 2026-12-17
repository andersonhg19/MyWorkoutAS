package com.myworkoutas.entreno;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

@DisplayName("Ciclo: un dia por fecha, sintomas de una lista cerrada y solo para su duena")
class CicloTest extends PostgresDeVerdad {

    private static Map<String, Object> dia(String fecha, int regla, List<String> sintomas, Integer energia) {
        Map<String, Object> m = new HashMap<>();
        m.put("fecha", fecha);
        m.put("regla", regla);
        m.put("sintomas", sintomas);
        m.put("energia", energia);
        return m;
    }

    @Test
    @DisplayName("guardar, reemplazar, listar, borrar y rechazar lo que no va")
    void dias() throws Exception {
        assertThat(error(ANA, "/v1/ciclo/dia/save", dia("2026-03-01", 2, List.of(), null))).isEqualTo(102);
        bien(ANA, "/v1/perfil/save", perfil("Ana", 3));
        bien(BETO, "/v1/perfil/save", perfil("Beto", 3));

        bien(ANA, "/v1/ciclo/dia/save", dia("2026-02-28", 3, List.of("colicos", "cansancio", "colicos"), 2));
        bien(ANA, "/v1/ciclo/dia/save", dia("2026-03-01", 2, List.of(), null));
        bien(ANA, "/v1/ciclo/dia/save", dia("2026-03-01", 1, List.of("dolor_cabeza"), 4));

        JsonNode todos = bien(ANA, "/v1/ciclo/dia/all", null);
        assertThat(todos).hasSize(2);
        assertThat(todos.get(0).get("sintomas")).hasSize(2);
        assertThat(todos.get(1).get("regla").asInt()).isEqualTo(1);
        assertThat(todos.get(1).get("energia").asInt()).isEqualTo(4);
        assertThat(bien(BETO, "/v1/ciclo/dia/all", null)).isEmpty();

        assertThat(error(ANA, "/v1/ciclo/dia/save", dia("2026-03-01", 1, List.of("otra cosa"), null))).isEqualTo(120);
        assertThat(error(ANA, "/v1/ciclo/dia/save", dia("2027-01-01", 1, List.of(), null))).isEqualTo(120);
        assertThat(error(ANA, "/v1/ciclo/dia/save", dia("2026-03-01", 5, List.of(), null))).isNotNull();

        bien(ANA, "/v1/ciclo/dia/delete/2026-03-01", null);
        assertThat(bien(ANA, "/v1/ciclo/dia/all", null)).hasSize(1);
        assertThat(error(ANA, "/v1/ciclo/dia/delete/2026-03-01", null)).isEqualTo(102);
        assertThat(error(BETO, "/v1/ciclo/dia/delete/2026-02-28", null)).isEqualTo(102);
    }
}
