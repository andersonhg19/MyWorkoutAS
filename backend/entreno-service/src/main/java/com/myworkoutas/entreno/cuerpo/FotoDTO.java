package com.myworkoutas.entreno.cuerpo;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.UUID;

/** {@code datos}: la imagen en base64. Al listar va vacia. */
public record FotoDTO(
        UUID id,
        @NotNull LocalDate fecha,
        @NotNull @Pattern(regexp = "frente|lado|espalda") String pose,
        @NotNull @Pattern(regexp = "image/(jpeg|webp|png)") String tipo,
        @NotBlank @Size(max = 1_400_000) String datos) {
}
