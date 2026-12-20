package com.myworkoutas.entreno.cuenta;

import com.fasterxml.jackson.databind.JsonNode;
import com.myworkoutas.entreno.PostgresDeVerdad;
import com.myworkoutas.entreno.dto.ResultDTO;
import com.myworkoutas.entreno.enums.Message.Msj;
import com.myworkoutas.entreno.exception.ValidationException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@DisplayName("Llevarse los datos y borrar la cuenta")
class CuentaTest extends PostgresDeVerdad {

    private static final String PNG = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

    private void llenar() throws Exception {
        bien(ANA, "/v1/perfil/save", perfil("Ana", 3));
        bien(BETO, "/v1/perfil/save", perfil("Beto", 3));
        entrenar(ANA, "2026-03-02", 20);
        entrenar(BETO, "2026-03-02", 20);
        bien(ANA, "/v1/cuerpo/medida/save", Map.of("fecha", "2026-03-01", "pesoKg", 70));
        bien(ANA, "/v1/cuerpo/foto/save", Map.of("fecha", "2026-03-01", "pose", "frente", "tipo", "image/png", "datos", PNG));
        bien(ANA, "/v1/ayuno/comer/empezar", null);
    }

    private int filas(long usuario) {
        return CuentaService.TABLAS.values().stream().mapToInt(t -> jdbc.queryForObject(
                "SELECT COUNT(*) FROM " + t + " WHERE usuario_id = ?", Integer.class, usuario)).sum();
    }

    @Test
    @DisplayName("ninguna tabla con datos de una persona se queda fuera")
    void todasLasTablas() {
        List<String> reales = jdbc.queryForList("SELECT table_name FROM information_schema.columns "
                + "WHERE column_name = 'usuario_id' AND table_schema = 'public'", String.class);
        assertThat(CuentaService.TABLAS.values()).containsExactlyInAnyOrderElementsOf(reales);
    }

    @Test
    @DisplayName("exportar trae solo lo mio, sin imagenes ni llaves")
    void exportar() throws Exception {
        llenar();
        JsonNode r = bien(ANA, "/v1/cuenta/exportar", null);
        assertThat(r.get("perfil").get(0).get("nombre").asText()).isEqualTo("Ana");
        assertThat(r.get("entrenos")).hasSize(1);
        assertThat(r.get("fotos").get(0).get("pose").asText()).isEqualTo("frente");
        assertThat(r.get("fotos").get(0).has("datos")).isFalse();
        assertThat(r.get("comidas")).hasSize(1);
        assertThat(r.toString()).doesNotContain("Beto", "usuario_id", "token_hash");
    }

    @Test
    @DisplayName("borrar quita todo lo mio, la casa vacia, y nada de nadie mas")
    void borrar() throws Exception {
        llenar();
        bien(ANA, "/v1/casa/save", Map.of("nombre", "Casa"));
        int deBeto = filas(BETO);
        when(auth.borrar(any(), eq("buena"))).thenReturn(new ResultDTO(Boolean.TRUE));
        bien(ANA, "/v1/cuenta/borrar", Map.of("clave", "buena"));
        assertThat(filas(ANA)).isZero();
        assertThat(filas(BETO)).isEqualTo(deBeto);
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM mwas_hogar", Integer.class)).isZero();
    }

    @Test
    @DisplayName("con la clave equivocada, o si auth no responde, no se pierde nada")
    void noSePierdeNada() throws Exception {
        llenar();
        int antes = filas(ANA);
        when(auth.borrar(any(), eq("mala"))).thenReturn(new ResultDTO(false, "Esa no es tu contraseña.", 101));
        assertThat(error(ANA, "/v1/cuenta/borrar", Map.of("clave", "mala"))).isEqualTo(101);
        assertThat(filas(ANA)).isEqualTo(antes);
        when(auth.borrar(any(), eq("caido"))).thenThrow(new ValidationException(Msj.cuentaNoBorrada, 503));
        assertThat(error(ANA, "/v1/cuenta/borrar", Map.of("clave", "caido"))).isEqualTo(503);
        assertThat(filas(ANA)).isEqualTo(antes);
        assertThat(error(ANA, "/v1/cuenta/borrar", Map.of("clave", ""))).isEqualTo(120);
    }
}
