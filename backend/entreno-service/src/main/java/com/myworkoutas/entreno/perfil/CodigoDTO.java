package com.myworkoutas.entreno.perfil;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CodigoDTO(@NotBlank @Size(max = 12) String codigo) { }
