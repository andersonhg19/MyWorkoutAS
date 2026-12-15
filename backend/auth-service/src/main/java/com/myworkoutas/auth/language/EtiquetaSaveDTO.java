package com.myworkoutas.auth.language;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record EtiquetaSaveDTO(
        @NotBlank @Size(max = 120) @Pattern(regexp = "[a-z0-9._-]+") String clave,
        @NotBlank @Size(max = 10) String idioma,
        @NotBlank @Size(max = 500) String texto) { }
