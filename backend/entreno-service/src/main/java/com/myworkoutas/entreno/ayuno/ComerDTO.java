package com.myworkoutas.entreno.ayuno;

import jakarta.validation.constraints.Pattern;

import java.time.Instant;

/**
 * "Voy a comer" (momento = inicio) o "Terminé de comer" (momento = fin; empezo = inicio si no se marco "Voy a
 * comer"). NULL = ahora. tipo NULL = comida.
 */
public record ComerDTO(Instant momento, Instant empezo, @Pattern(regexp = "comida|snack|bebida") String tipo) {
}
