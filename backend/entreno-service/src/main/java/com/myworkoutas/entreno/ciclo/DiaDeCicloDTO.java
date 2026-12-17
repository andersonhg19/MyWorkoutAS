package com.myworkoutas.entreno.ciclo;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

/** Un dia del ciclo: regla 0 a 3, sintomas de una lista cerrada y energia 1 a 5 (opcional). */
public record DiaDeCicloDTO(
        @NotNull LocalDate fecha,
        @NotNull @Min(0) @Max(3) Integer regla,
        @NotNull @Size(max = 12) List<String> sintomas,
        @Min(1) @Max(5) Integer energia) {

    static DiaDeCicloDTO de(DiaDeCiclo d) {
        return new DiaDeCicloDTO(d.getFecha(), d.getRegla(), d.getSintomas(), d.getEnergia());
    }
}
