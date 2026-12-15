package com.myworkoutas.entreno.semana;

import java.time.LocalDate;
import java.util.List;

/**
 * Lo que la casa ve de cada quien: nombre, dias y puntos. Nunca peso, kcal, pulso, velocidad ni motivo de pausa.
 * {@code reto} y {@code tabla} vienen null/vacia si no hay al menos dos personas activas.
 */
public record CasaSemanaDTO(String nombre, String codigo, LocalDate lunes, Reto reto, List<Fila> tabla) {

    public record Reto(int meta, int avance, boolean logrado) { }

    /** {@code estado}: ACTIVA (con lugar y puntos), PRIMERA_SEMANA o EN_PAUSA. */
    public record Fila(String nombre, boolean yo, String estado, Integer lugar, Integer puntos, int dias, int meta) { }
}
