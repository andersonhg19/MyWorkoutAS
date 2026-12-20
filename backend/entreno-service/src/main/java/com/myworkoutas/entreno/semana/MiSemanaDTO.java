package com.myworkoutas.entreno.semana;

import com.myworkoutas.entreno.motivacion.Reglas;

import java.time.LocalDate;
import java.util.List;

/**
 * @param minutosPorDia de lunes a domingo
 * @param ultimas las 8 semanas anteriores, de la mas vieja a la mas nueva
 */
public record MiSemanaDTO(LocalDate hoy, Reglas.Semana semana, List<Integer> minutosPorDia, Reglas.Racha racha,
                          PausaDTO pausa, List<Reglas.Semana> ultimas, RachaDiasDTO rachaDias) { }
