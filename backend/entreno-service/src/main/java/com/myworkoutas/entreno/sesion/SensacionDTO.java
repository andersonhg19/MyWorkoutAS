package com.myworkoutas.entreno.sesion;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record SensacionDTO(@NotNull @Pattern(regexp = "bien|cansancio|dolor") String sensacion) { }
