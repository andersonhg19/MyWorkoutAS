package com.myworkoutas.entreno.diagnostico;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

/** Lineas de lo que la web hablo con la cinta: ordenes, respuestas y errores. Sin datos de salud. */
public record BitacoraDTO(@NotNull @Size(max = 400) List<@NotNull @Size(max = 300) String> lineas) {
}
