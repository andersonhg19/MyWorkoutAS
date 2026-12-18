package com.myworkoutas.entreno;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

@DisplayName("Perfil y casa")
class PerfilYCasaTest extends PostgresDeVerdad {

    @Test
    @DisplayName("al principio no hay perfil; se crea, se cambia y guarda el plan")
    void perfil() throws Exception {
        assertThat(bien(ANA, "/v1/perfil/mio", null).isNull()).isTrue();
        assertThat(error(ANA, "/v1/perfil/plan", Map.of("id", "P1"))).isEqualTo(102);

        bien(ANA, "/v1/perfil/save", perfil(" Ana ", 3));
        bien(ANA, "/v1/perfil/plan", Map.of("id", "P1", "semana", 2));
        bien(ANA, "/v1/perfil/save", perfil("Ana", 4));

        JsonNode p = bien(ANA, "/v1/perfil/mio", null);
        assertThat(p.get("nombre").asText()).isEqualTo("Ana");
        assertThat(p.get("diasSemana").asInt()).isEqualTo(4);
        assertThat(p.at("/entreno/nivel").asText()).isEqualTo("poco");
        assertThat(p.at("/plan/semana").asInt()).as("guardar el perfil no pierde el plan").isEqualTo(2);
        bien(ANA, "/v1/perfil/plan", Map.of());
        assertThat(bien(ANA, "/v1/perfil/mio", null).get("plan").isNull()).isTrue();
    }

    @Test
    @DisplayName("rechaza datos imposibles y cajones de texto enormes")
    void perfilInvalido() throws Exception {
        assertThat(error(ANA, "/v1/perfil/save", perfil("Ana", 7))).isEqualTo(120);
        assertThat(error(ANA, "/v1/perfil/save", perfil("", 3))).isEqualTo(120);
        assertThat(error(ANA, "/v1/perfil/save", perfil("Ana", 3).put("pesoKg", 900))).isEqualTo(120);
        assertThat(error(ANA, "/v1/perfil/save", perfil("Ana", 3).put("sexo", "Z"))).isEqualTo(120);
        var grande = perfil("Ana", 3);
        grande.putObject("entreno").put("x", "a".repeat(12_000));
        bien(ANA, "/v1/perfil/save", grande);
        var gordo = perfil("Ana", 3);
        gordo.putObject("entreno").put("x", "a".repeat(17_000));
        assertThat(error(ANA, "/v1/perfil/save", gordo)).as("tope de 16000").isEqualTo(120);
        assertThat(error(ANA, "/v1/perfil/save", "{roto")).isEqualTo(120);
        assertThat(error(ANA, "/v1/perfil/save", "{\"nacimiento\":\"hola\"}")).isEqualTo(120);
    }

    @Test
    @DisplayName("una casa: se crea, se entra con el codigo en minusculas, se sale y la vacia desaparece")
    void casa() throws Exception {
        bien(ANA, "/v1/perfil/save", perfil("Ana", 3));
        bien(BETO, "/v1/perfil/save", perfil("Beto", 3));
        assertThat(bien(ANA, "/v1/semana/casa", null).isNull()).isTrue();
        assertThat(error(ANA, "/v1/casa/salir", null)).isEqualTo(102);
        assertThat(error(ANA, "/v1/casa/codigo", null)).isEqualTo(102);

        String codigo = bien(ANA, "/v1/casa/save", Map.of("nombre", "Casa")).get("codigo").asText();
        assertThat(codigo).hasSize(8);
        assertThat(error(ANA, "/v1/casa/save", Map.of("nombre", "Otra"))).isEqualTo(101);
        assertThat(error(BETO, "/v1/casa/unirse", Map.of("codigo", "NOEXISTE"))).isEqualTo(102);
        assertThat(bien(BETO, "/v1/casa/unirse", Map.of("codigo", codigo.toLowerCase())).get("nombre").asText())
                .isEqualTo("Casa");

        String nuevo = bien(BETO, "/v1/casa/codigo", null).get("codigo").asText();
        assertThat(nuevo).isNotEqualTo(codigo);
        bien(BETO, "/v1/casa/salir", null);
        assertThat(error(BETO, "/v1/casa/unirse", Map.of("codigo", codigo))).isEqualTo(102);
        bien(ANA, "/v1/casa/salir", null);
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM mwas_hogar", Integer.class)).isZero();
    }

    @Test
    @DisplayName("el codigo no se adivina probando, y en una casa caben 10")
    void limites() throws Exception {
        bien(77, "/v1/perfil/save", perfil("Curiosa", 3));
        for (int i = 0; i < 10; i++) error(77, "/v1/casa/unirse", Map.of("codigo", "MAL" + i));
        assertThat(error(77, "/v1/casa/unirse", Map.of("codigo", "MAL"))).isEqualTo(429);

        bien(ANA, "/v1/perfil/save", perfil("Ana", 3));
        String codigo = bien(ANA, "/v1/casa/save", Map.of("nombre", "Casa")).get("codigo").asText();
        for (long u = 10; u < 19; u++) {
            bien(u, "/v1/perfil/save", perfil("P" + u, 3));
            bien(u, "/v1/casa/unirse", Map.of("codigo", codigo));
        }
        bien(BETO, "/v1/perfil/save", perfil("Beto", 3));
        assertThat(error(BETO, "/v1/casa/unirse", Map.of("codigo", codigo))).isEqualTo(120);
    }
}
