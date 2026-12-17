package com.myworkoutas.entreno.sesion;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/** {@code muestras} solo viene al abrir un entreno; en el historial viene null. */
public record SesionDTO(UUID id, Instant inicio, Instant fin, LocalDate dia, int segundos, int distanciaM,
                        int desnivelM, int kcal, Integer pulsoMedio, Integer pulsoMax, String nombre,
                        String planRef, boolean manual, String sensacion, List<Muestra> muestras,
                        Integer pasos, Integer segundosActivos) {

    static SesionDTO de(Sesion s, List<Muestra> muestras) {
        return new SesionDTO(s.getId(), s.getInicio(), s.getFin(), s.getDiaLocal(), s.getSegundos(),
                s.getDistanciaM(), s.getDesnivelM(), s.getKcal(), s.getPulsoMedio(), s.getPulsoMax(),
                s.getNombre(), s.getPlanRef(), s.getManual(), s.getSensacion(), muestras,
                s.getPasos(), s.getSegundosActivos());
    }
}
