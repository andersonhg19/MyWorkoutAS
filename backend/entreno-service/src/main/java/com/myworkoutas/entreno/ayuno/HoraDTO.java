package com.myworkoutas.entreno.ayuno;

import java.time.Instant;

/** Una hora: el fin (NULL = ahora) o el nuevo inicio. */
public record HoraDTO(Instant hora) {
}
