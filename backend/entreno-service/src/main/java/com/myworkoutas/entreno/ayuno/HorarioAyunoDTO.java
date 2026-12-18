package com.myworkoutas.entreno.ayuno;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.math.BigDecimal;

public record HorarioAyunoDTO(
        @NotNull @Pattern(regexp = "12:12|14:10|16:8|18:6|20:4|23:1") String protocolo,
        @NotNull @DecimalMin("10") @DecimalMax("23") BigDecimal metaHoras,
        @NotNull @Pattern(regexp = "([01][0-9]|2[0-3]):[0-5][0-9]") String inicioLocal) {

    static HorarioAyunoDTO de(HorarioAyuno h) {
        return new HorarioAyunoDTO(h.getProtocolo(), h.getMetaHoras(), h.getInicioLocal());
    }
}
