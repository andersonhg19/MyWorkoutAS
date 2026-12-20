package com.myworkoutas.entreno.semana;

import com.myworkoutas.entreno.motivacion.Anillos;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * La racha por dias: cuantos dias ha cerrado sus anillos sin fallar ninguna semana.
 *
 * @param protectores los que le quedan
 * @param hoyHecho ya cerro los anillos de hoy
 * @param hoyProtegido uso un protector para hoy
 * @param metas las que rigen hoy
 * @param metasDePartida la persona no ha puesto las suyas: son las que propone la app
 * @param actividad lo hecho cada dia con movimiento, para el calendario y los anillos
 * @param protegidos dias cubiertos con un protector puesto a mano
 */
public record RachaDiasDTO(int dias, int mejor, int protectores, boolean hoyHecho, boolean hoyProtegido,
                           Anillos.Metas metas, boolean metasDePartida, Map<LocalDate, Dia> actividad,
                           List<LocalDate> protegidos) {

    /** {@code parte}: de 0 a 100, 100 = anillos cerrados. */
    public record Dia(int minutos, int kcal, int pasos, BigDecimal km, int parte) {
        static Dia de(Anillos.Hecho h, int parte) {
            return new Dia(h.minutos(), h.kcal(), h.pasos(), Anillos.km(h), parte);
        }
    }
}
