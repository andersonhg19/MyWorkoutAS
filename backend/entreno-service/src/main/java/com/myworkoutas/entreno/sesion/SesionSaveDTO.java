package com.myworkoutas.entreno.sesion;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record SesionSaveDTO(
        @NotNull UUID id,
        @NotNull Instant inicio,
        @NotNull Instant fin,
        @NotNull @Min(0) @Max(43200) Integer segundos,
        @NotNull @Min(0) @Max(200000) Integer distanciaM,
        @NotNull @Min(0) @Max(20000) Integer desnivelM,
        @NotNull @Min(0) @Max(10000) Integer kcal,
        @Min(30) @Max(230) Integer pulsoMedio,
        @Min(30) @Max(230) Integer pulsoMax,
        @NotBlank @Size(max = 120) String nombre,
        @Size(max = 60) String planRef,
        @NotNull Boolean manual,
        @Pattern(regexp = "facil|bien|cansancio|dolor") String sensacion,
        @NotNull @Size(max = 20000) List<Muestra> muestras,
        @Min(0) @Max(200000) Integer pasos,
        @Min(0) @Max(43200) Integer segundosActivos) { }
