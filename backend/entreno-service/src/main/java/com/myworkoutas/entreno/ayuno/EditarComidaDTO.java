package com.myworkoutas.entreno.ayuno;

import jakarta.validation.constraints.NotNull;

import java.time.Instant;

/** Corrige cuando empezo y termino una comida ya cerrada. */
public record EditarComidaDTO(@NotNull Instant inicio, @NotNull Instant fin) {
}
