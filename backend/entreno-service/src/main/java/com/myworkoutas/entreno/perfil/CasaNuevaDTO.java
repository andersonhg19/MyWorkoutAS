package com.myworkoutas.entreno.perfil;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CasaNuevaDTO(@NotBlank @Size(max = 60) String nombre) { }
