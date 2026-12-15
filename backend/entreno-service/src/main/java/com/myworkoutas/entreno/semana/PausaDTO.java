package com.myworkoutas.entreno.semana;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.time.LocalDate;

public record PausaDTO(@NotNull LocalDate desde, @NotNull LocalDate hasta,
                       @Pattern(regexp = "lesion|viaje|descanso|otro") String motivo) { }
