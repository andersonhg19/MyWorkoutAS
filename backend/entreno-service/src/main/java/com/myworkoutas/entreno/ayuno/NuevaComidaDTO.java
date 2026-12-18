package com.myworkoutas.entreno.ayuno;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;

/** momento NULL = ahora. Hasta 7 dias atras, nunca en el futuro. */
public record NuevaComidaDTO(
        @NotNull @Pattern(regexp = "comida|snack|bebida|sin_calorias") String tipo,
        Instant momento,
        @Size(max = 140) String nota) {
}
