package com.myworkoutas.entreno.ayuno;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/** automatico = empezo solo al terminar de comer. */
public record AyunoDTO(UUID id, String protocolo, BigDecimal metaHoras, Instant inicio, Instant fin,
        boolean automatico) {

    static AyunoDTO de(Ayuno a) {
        return new AyunoDTO(a.getId(), a.getProtocolo(), a.getMetaHoras(), a.getInicio(), a.getFin(),
                a.isAutomatico());
    }
}
