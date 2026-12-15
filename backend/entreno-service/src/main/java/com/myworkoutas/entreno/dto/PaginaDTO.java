package com.myworkoutas.entreno.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

public record PaginaDTO(@Min(0) int page, @Min(1) @Max(100) int size) { }
