package com.myworkoutas.entreno.ayuno;

import java.time.Instant;
import java.util.UUID;

public record ComidaDTO(UUID id, Instant momento, String tipo, String nota) {

    static ComidaDTO de(Comida c) {
        return new ComidaDTO(c.getId(), c.getMomento(), c.getTipo(), c.getNota());
    }
}
