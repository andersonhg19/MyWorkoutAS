package com.myworkoutas.entreno.semana;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * La racha por dias: cuantos dias ha entrenado sin fallar ninguna semana.
 *
 * @param protectores los que le quedan
 * @param hoyHecho ya entreno hoy
 * @param hoyProtegido uso un protector para hoy
 * @param actividad minutos de cada dia con movimiento, para el calendario
 * @param protegidos dias cubiertos con un protector puesto a mano
 */
public record RachaDiasDTO(int dias, int mejor, int protectores, boolean hoyHecho, boolean hoyProtegido,
                           Map<LocalDate, Integer> actividad, List<LocalDate> protegidos) { }
