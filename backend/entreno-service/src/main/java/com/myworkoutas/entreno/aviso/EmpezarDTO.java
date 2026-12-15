package com.myworkoutas.entreno.aviso;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record EmpezarDTO(@NotNull @Pattern(regexp = "caminar|correr|prueba") String tipo) { }
