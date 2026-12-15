package com.myworkoutas.entreno.aviso;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalTime;
import java.util.List;

/** {@code apagadoSolo}: se apago tras varios avisos sin respuesta; la web pregunta si cambiamos la hora. */
public record RecordatorioDTO(
        @NotNull Boolean activo,
        @NotNull @Size(min = 1, max = 7) List<@NotNull @Min(1) @Max(7) Integer> dias,
        @NotNull LocalTime hora,
        @NotBlank @Size(max = 80) String que,
        @NotBlank @Size(max = 80) String planB,
        Boolean apagadoSolo) { }
