package com.myworkoutas.entreno.ayuno;

import java.time.Instant;
import java.util.UUID;

/** fin NULL = comiendo ahora. */
public record ComidaDTO(UUID id, Instant momento, Instant fin, boolean finAuto, boolean sinInicio, String tipo,
        String nota) {

    static ComidaDTO de(Comida c) {
        return new ComidaDTO(c.getId(), c.getMomento(), c.getFin(), c.isFinAuto(), c.isSinInicio(), c.getTipo(),
                c.getNota());
    }
}
