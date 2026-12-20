package com.myworkoutas.entreno.semana;

import java.time.LocalDate;
import java.util.List;

/**
 * Lo que la casa ve de cada quien: nombre, dias y puntos. Nunca peso, kcal, pulso, velocidad ni motivo de pausa.
 * {@code reto} y {@code tabla} vienen null/vacia si no hay al menos dos personas activas.
 * {@code rachaCasa}: semanas seguidas en que TODOS cumplieron (la menor de las rachas); null si son menos de dos.
 */
public record CasaSemanaDTO(String nombre, String codigo, LocalDate lunes, Reto reto, List<Fila> tabla,
                            Integer rachaCasa) {

    public record Reto(int meta, int avance, boolean logrado) { }

    /**
     * {@code estado}: ACTIVA (con lugar y puntos), PRIMERA_SEMANA o EN_PAUSA.
     * {@code racha}: dias entrenados sin fallar una semana, la misma que ve cada quien en su inicio.
     */
    public record Fila(String nombre, boolean yo, String estado, Integer lugar, Integer puntos, int dias, int meta,
                       int racha) { }
}
