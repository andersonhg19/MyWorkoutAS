package com.myworkoutas.entreno.ayuno;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record AyunoDTO(UUID id, String protocolo, BigDecimal metaHoras, Instant inicio, Instant fin) {

    static AyunoDTO de(Ayuno a) {
        return new AyunoDTO(a.getId(), a.getProtocolo(), a.getMetaHoras(), a.getInicio(), a.getFin());
    }
}
