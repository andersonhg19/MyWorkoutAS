package com.myworkoutas.entreno;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.Collections;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

@DisplayName("Bitacora de la cinta: solo va al log")
class BitacoraTest extends PostgresDeVerdad {

    @Test
    @DisplayName("acepta lineas, rechaza demasiadas o muy largas")
    void bitacora() throws Exception {
        assertThat(bien(ANA, "/v1/diagnostico/cinta", Map.of("lineas", List.of("-> 2ad9 07", "<- 2ad9 80 07 01\nfalsa")))
                .asInt()).isEqualTo(2);
        assertThat(error(ANA, "/v1/diagnostico/cinta", Map.of("lineas", Collections.nCopies(401, "x")))).isEqualTo(120);
        assertThat(error(ANA, "/v1/diagnostico/cinta", Map.of("lineas", List.of("x".repeat(301))))).isEqualTo(120);
    }
}
