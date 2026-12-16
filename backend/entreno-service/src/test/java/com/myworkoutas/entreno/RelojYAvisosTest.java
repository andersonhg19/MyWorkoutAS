package com.myworkoutas.entreno;

import com.fasterxml.jackson.databind.JsonNode;
import com.myworkoutas.entreno.aviso.RecordatorioService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

@DisplayName("Reloj y recordatorios")
class RelojYAvisosTest extends PostgresDeVerdad {

    @Autowired private RecordatorioService recordatorios;

    @BeforeEach
    void preparar() throws Exception {
        when(cartero.enviar(anyString(), anyString(), anyString(), anyInt())).thenReturn(true);
        bien(ANA, "/v1/perfil/save", perfil("Ana", 3));
    }

    /** Llama como el Atajo: sin sesion. */
    private JsonNode atajo(String enlace, String accion, String texto) throws Exception {
        String ruta = enlace.substring(enlace.indexOf("/myworkoutas"));
        var r = mvc.perform(post(ruta + accion).contextPath("/myworkoutas").contentType(MediaType.TEXT_PLAIN)
                .content(texto)).andReturn().getResponse();
        assertThat(r.getStatus()).isEqualTo(200);
        return json.readTree(r.getContentAsString(StandardCharsets.UTF_8));
    }

    private JsonNode conGet(String enlace, String accion) throws Exception {
        String ruta = enlace.substring(enlace.indexOf("/v1/"));
        var r = mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get(ruta + accion))
                .andReturn().getResponse();
        assertThat(r.getStatus()).isEqualTo(200);
        return json.readTree(r.getContentAsString(StandardCharsets.UTF_8));
    }

    @Test
    @DisplayName("sin reloj vinculado empezar no es un error; vinculado, avisa solo a su telefono y sin datos")
    void empezar() throws Exception {
        assertThat(bien(ANA, "/v1/reloj/empezar", Map.of("tipo", "caminar")).asBoolean()).isFalse();
        JsonNode v = bien(ANA, "/v1/reloj/vincular", null);
        assertThat(v.get("enlace").asText()).startsWith("https://casa.prueba:7061/ENTRENO-SERVICE/myworkoutas/v1/atajo/");

        assertThat(bien(ANA, "/v1/reloj/empezar", Map.of("tipo", "caminar")).asBoolean()).isTrue();
        verify(cartero).enviar(v.get("tema").asText(), "Empieza tu entreno", "MWAS-CAMINAR", 5);
        bien(ANA, "/v1/reloj/empezar", Map.of("tipo", "correr"));
        verify(cartero).enviar(v.get("tema").asText(), "Empieza tu entreno", "MWAS-CORRER", 5);
        assertThat(error(ANA, "/v1/reloj/empezar", Map.of("tipo", "volar"))).isEqualTo(120);

        when(cartero.enviar(anyString(), anyString(), anyString(), anyInt())).thenReturn(false);
        assertThat(bien(ANA, "/v1/reloj/empezar", Map.of("tipo", "caminar")).asBoolean()).isFalse();
    }

    @Test
    @DisplayName("el Atajo confirma el arranque; el enlace no vuelve a salir y renovar mata el viejo")
    void confirma() throws Exception {
        String enlace = bien(ANA, "/v1/reloj/vincular", null).get("enlace").asText();
        assertThat(bien(ANA, "/v1/reloj/estado", null).get("ultimoArranque").isNull()).isTrue();
        assertThat(atajo(enlace, "/inicio", "").get("correct").asBoolean()).isTrue();

        assertThat(atajo(enlace, "/fin", "").get("correct").asBoolean()).isTrue();
        assertThat(conGet(enlace, "/inicio").get("correct").asBoolean())
                .as("la automatizacion del iPhone hace GET por defecto").isTrue();
        assertThat(conGet(enlace, "/fin").get("correct").asBoolean()).isTrue();

        JsonNode e = bien(ANA, "/v1/reloj/estado", null);
        assertThat(e.get("ultimoArranque").asText()).isNotBlank();
        assertThat(e.get("ultimoFin").asText()).as("el reloj avisa que termino").isNotBlank();
        assertThat(e.get("enlace").isNull()).isTrue();
        assertThat(jdbc.queryForObject("SELECT token_hash FROM mwas_canal", String.class))
                .as("en la base solo queda la huella").isNotEqualTo(enlace.substring(enlace.lastIndexOf('/') + 1));

        bien(ANA, "/v1/reloj/vincular", null);
        assertThat(atajo(enlace, "/inicio", "").get("errorCode").asInt()).isEqualTo(102);
        assertThat(atajo(enlace, "/fin", "").get("errorCode").asInt()).isEqualTo(102);
        bien(ANA, "/v1/reloj/desvincular", null);
        assertThat(bien(ANA, "/v1/reloj/estado", null).get("vinculado").asBoolean()).isFalse();
    }

    @Test
    @DisplayName("el pulso del reloj se pega al entreno de ese rato; lo de fuera y lo raro se ignora")
    void pulso() throws Exception {
        String enlace = bien(ANA, "/v1/reloj/vincular", null).get("enlace").asText();
        String id = entrenar(ANA, "2026-03-02", 20).get("id").asText();
        JsonNode r = atajo(enlace, "/pulso", """
                fecha,pulso
                2026-03-02T17:50:00-05:00,60
                2026-03-02T18:05:00-05:00,110.4
                2026-03-02T18:10:00-05:00,130
                2026-03-02T18:11:00-05:00,999
                sin coma
                """);
        assertThat(r.get("correct").asBoolean()).isTrue();
        JsonNode s = bien(ANA, "/v1/sesion/get/" + id, null);
        assertThat(s.get("pulsoMedio").asInt()).isEqualTo(120);
        assertThat(s.get("pulsoMax").asInt()).isEqualTo(130);

        for (String nada : List.of("x", "2026-03-01T10:00:00-05:00,90",
                "2026-03-02T17:50:00-05:00,60\n2026-03-02T19:50:00-05:00,60")) {
            assertThat(atajo(enlace, "/pulso", nada).get("errorCode").asInt()).isEqualTo(102);
        }
    }

    @Test
    @DisplayName("hay tope de avisos por hora")
    void tope() throws Exception {
        bien(50, "/v1/perfil/save", perfil("Prisa", 3));
        bien(50, "/v1/reloj/vincular", null);
        for (int i = 0; i < 30; i++) bien(50, "/v1/reloj/empezar", Map.of("tipo", "prueba"));
        assertThat(error(50, "/v1/reloj/empezar", Map.of("tipo", "prueba"))).isEqualTo(429);
    }

    // ------------------------------------------------------------ recordatorio

    private void recordar(String hora, Integer... dias) throws Exception {
        bien(ANA, "/v1/recordatorio/save", Map.of("activo", true, "dias", List.of(dias), "hora", hora,
                "que", "Tu caminata de 20 min", "planB", "10 minutos"));
    }

    private void enviados(int veces) {
        verify(cartero, times(veces)).enviar(anyString(), eq("Tu caminata de 20 min"), any(), eq(3));
    }

    @Test
    @DisplayName("sale a su hora, el dia elegido y una sola vez")
    void aSuHora() throws Exception {
        assertThat(bien(ANA, "/v1/recordatorio/mio", null).isNull()).isTrue();
        bien(ANA, "/v1/reloj/vincular", null);
        recordar("19:30", 1, 3, 1);
        assertThat(bien(ANA, "/v1/recordatorio/mio", null).get("dias").toString()).isEqualTo("[1,3]");

        reloj.ir("2026-03-03T00:29:00Z");
        recordatorios.repasar();
        enviados(0);
        reloj.ir("2026-03-03T00:31:00Z");
        recordatorios.repasar();
        recordatorios.repasar();
        enviados(1);
        reloj.ir("2026-03-04T00:31:00Z");
        recordatorios.repasar();
        enviados(1);
        reloj.ir("2026-03-05T01:00:00Z");
        recordatorios.repasar();
        enviados(1);
    }

    @Test
    @DisplayName("calla si ya entreno hoy, si la semana esta cumplida, en pausa o sin telefono")
    void calla() throws Exception {
        recordar("19:30", 1, 2, 3, 4, 5, 6, 7);
        reloj.ir("2026-03-03T00:31:00Z");
        recordatorios.repasar();
        bien(ANA, "/v1/reloj/vincular", null);
        entrenar(ANA, "2026-03-03", 20);
        reloj.ir("2026-03-04T00:31:00Z");
        recordatorios.repasar();
        bien(ANA, "/v1/pausa/save", Map.of("desde", "2026-03-04", "hasta", "2026-03-05"));
        reloj.ir("2026-03-05T00:31:00Z");
        recordatorios.repasar();
        verify(cartero, never()).enviar(anyString(), anyString(), anyString(), anyInt());
    }

    @Test
    @DisplayName("tras 4 avisos sin respuesta se apaga solo; un entreno a tiempo reinicia la cuenta")
    void seApaga() throws Exception {
        bien(ANA, "/v1/reloj/vincular", null);
        recordar("12:00", 1, 2, 3, 4, 5, 6, 7);
        String[] dias = {"02", "03", "04", "05", "06", "07", "08"};
        for (int i = 0; i < dias.length; i++) {
            reloj.ir("2026-03-" + dias[i] + "T17:01:00Z");
            recordatorios.repasar();
            if (i == 1) {
                reloj.ir("2026-03-03T18:30:00Z");
                bien(ANA, "/v1/sesion/save", entreno("2026-03-03T18:00:00Z", 20));
            }
        }
        enviados(6);
        JsonNode r = bien(ANA, "/v1/recordatorio/mio", null);
        assertThat(r.get("activo").asBoolean()).isFalse();
        assertThat(r.get("apagadoSolo").asBoolean()).isTrue();
        recordar("13:00", 1);
        assertThat(bien(ANA, "/v1/recordatorio/mio", null).get("apagadoSolo").asBoolean()).isFalse();
    }

    @Test
    @DisplayName("un aviso ignorado se cuenta una vez, aunque se repase cada minuto")
    void cuentaUnaVez() throws Exception {
        bien(ANA, "/v1/reloj/vincular", null);
        recordar("12:00", 1, 2, 3, 4, 5, 6, 7);
        reloj.ir("2026-03-02T17:01:00Z");
        recordatorios.repasar();
        reloj.ir("2026-03-03T15:00:00Z");
        bien(ANA, "/v1/sesion/save", entreno("2026-03-03T14:00:00Z", 20));
        for (int minuto = 1; minuto < 15; minuto++) {
            reloj.ir("2026-03-03T17:%02d:00Z".formatted(minuto));
            recordatorios.repasar();
        }
        assertThat(bien(ANA, "/v1/recordatorio/mio", null).get("activo").asBoolean()).isTrue();
        enviados(1);
    }
}
