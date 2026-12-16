package com.myworkoutas.entreno;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.Base64;
import java.util.HashMap;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

@DisplayName("Mi cuerpo: peso, medidas y fotos privadas")
class CuerpoTest extends PostgresDeVerdad {

    private static final byte[] JPEG = {(byte) 0xff, (byte) 0xd8, (byte) 0xff, (byte) 0xe0, 1, 2, 3, 4};

    private static Map<String, Object> medida(String fecha, Object peso) {
        Map<String, Object> m = new HashMap<>();
        m.put("fecha", fecha);
        m.put("pesoKg", peso);
        m.put("cinturaCm", 110.26);
        return m;
    }

    private static Map<String, Object> foto(byte[] datos) {
        return Map.of("fecha", "2026-03-01", "pose", "frente", "tipo", "image/jpeg",
                "datos", Base64.getEncoder().encodeToString(datos));
    }

    @Test
    @DisplayName("el peso mas reciente pasa al perfil; el mismo dia se reemplaza; ajeno no se ve")
    void medidas() throws Exception {
        assertThat(error(ANA, "/v1/cuerpo/medida/save", medida("2026-03-01", 80))).isEqualTo(102);
        bien(ANA, "/v1/perfil/save", perfil("Ana", 3));
        bien(BETO, "/v1/perfil/save", perfil("Beto", 3));

        bien(ANA, "/v1/cuerpo/medida/save", medida("2026-02-20", 82));
        bien(ANA, "/v1/cuerpo/medida/save", medida("2026-03-01", 81));
        bien(ANA, "/v1/cuerpo/medida/save", medida("2026-03-01", 80.44));
        bien(ANA, "/v1/cuerpo/medida/save", medida("2026-02-25", null));

        JsonNode todas = bien(ANA, "/v1/cuerpo/medida/all", null);
        assertThat(todas).hasSize(3);
        assertThat(todas.get(2).get("pesoKg").decimalValue()).isEqualByComparingTo("80.4");
        assertThat(todas.get(2).get("cinturaCm").decimalValue()).isEqualByComparingTo("110.3");
        assertThat(bien(ANA, "/v1/perfil/mio", null).get("pesoKg").decimalValue()).isEqualByComparingTo("80.4");
        assertThat(bien(BETO, "/v1/cuerpo/medida/all", null)).isEmpty();

        bien(ANA, "/v1/cuerpo/medida/delete/2026-03-01", null);
        assertThat(bien(ANA, "/v1/perfil/mio", null).get("pesoKg").decimalValue())
                .as("borrar no cambia el perfil").isEqualByComparingTo("80.4");
        assertThat(error(ANA, "/v1/cuerpo/medida/delete/2026-03-01", null)).isEqualTo(102);
        assertThat(error(ANA, "/v1/cuerpo/medida/save", medida("2027-01-01", 80))).isEqualTo(120);
        assertThat(error(ANA, "/v1/cuerpo/medida/save", medida("2026-03-01", 900))).isEqualTo(120);
        assertThat(error(ANA, "/v1/cuerpo/medida/save", medida("1999-12-31", 80))).isEqualTo(120);
    }

    @Test
    @DisplayName("fotos: solo imagenes de verdad, solo su dueno las ve y las borra")
    void fotos() throws Exception {
        bien(ANA, "/v1/perfil/save", perfil("Ana", 3));
        bien(BETO, "/v1/perfil/save", perfil("Beto", 3));
        String id = bien(ANA, "/v1/cuerpo/foto/save", foto(JPEG)).get("id").asText();

        JsonNode lista = bien(ANA, "/v1/cuerpo/foto/all", null);
        assertThat(lista).hasSize(1);
        assertThat(lista.get(0).get("datos").isNull()).isTrue();
        assertThat(bien(ANA, "/v1/cuerpo/foto/get/" + id, null).get("datos").asText())
                .isEqualTo(Base64.getEncoder().encodeToString(JPEG));
        assertThat(error(BETO, "/v1/cuerpo/foto/get/" + id, null)).isEqualTo(102);
        assertThat(error(BETO, "/v1/cuerpo/foto/delete/" + id, null)).isEqualTo(102);

        assertThat(error(ANA, "/v1/cuerpo/foto/save", foto("<script>".getBytes()))).isEqualTo(120);
        assertThat(error(ANA, "/v1/cuerpo/foto/save",
                Map.of("fecha", "2026-03-01", "pose", "frente", "tipo", "image/jpeg", "datos", "%%%"))).isEqualTo(120);
        assertThat(error(ANA, "/v1/cuerpo/foto/save",
                Map.of("fecha", "2026-03-01", "pose", "cara", "tipo", "image/jpeg", "datos", "AA=="))).isEqualTo(120);

        assertThat(error(ANA, "/v1/cuerpo/foto/save", foto(new byte[1_000_001]))).isEqualTo(120);
        assertThat(error(ANA, "/v1/cuerpo/foto/save", Map.of("fecha", "2027-03-01", "pose", "frente",
                "tipo", "image/jpeg", "datos", "AA=="))).isEqualTo(120);
        for (int i = 1; i < 120; i++) {
            jdbc.update("INSERT INTO mwas_foto VALUES (gen_random_uuid(), ?, DATE '2026-03-01', 'lado', "
                    + "'image/jpeg', '\\xffd8'::bytea, now())", ANA);
        }
        assertThat(error(ANA, "/v1/cuerpo/foto/save", foto(JPEG))).as("tope de 120 fotos").isEqualTo(120);
        bien(ANA, "/v1/cuerpo/foto/delete/" + id, null);
        assertThat(bien(ANA, "/v1/cuerpo/foto/all", null).toString()).doesNotContain(id);
    }
}
