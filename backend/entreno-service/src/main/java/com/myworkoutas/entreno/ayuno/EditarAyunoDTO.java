package com.myworkoutas.entreno.ayuno;

import jakarta.validation.constraints.NotNull;

import java.time.Instant;

/** Corregir un ayuno terminado o anotar uno que se olvido: inicio y fin, sin solaparse con otro. */
public record EditarAyunoDTO(@NotNull Instant inicio, @NotNull Instant fin) {
}
