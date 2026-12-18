package com.myworkoutas.entreno.cuerpo;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Todo en kg y cm: la web convierte si la persona usa libras o pulgadas. Lo que falte queda vacio. */
public record MedidaDTO(
        @NotNull LocalDate fecha,
        @DecimalMin("25") @DecimalMax("300") BigDecimal pesoKg,
        @DecimalMin("10") @DecimalMax("300") BigDecimal cuelloCm,
        @DecimalMin("10") @DecimalMax("300") BigDecimal pechoCm,
        @DecimalMin("10") @DecimalMax("300") BigDecimal cinturaCm,
        @DecimalMin("10") @DecimalMax("300") BigDecimal caderaCm,
        @DecimalMin("10") @DecimalMax("300") BigDecimal brazoCm,
        @DecimalMin("10") @DecimalMax("300") BigDecimal musloCm,
        @DecimalMin("10") @DecimalMax("300") BigDecimal pantorrillaCm) {

    static MedidaDTO de(Medida m) {
        return new MedidaDTO(m.getFecha(), m.getPesoKg(), m.getCuelloCm(), m.getPechoCm(), m.getCinturaCm(),
                m.getCaderaCm(), m.getBrazoCm(), m.getMusloCm(), m.getPantorrillaCm());
    }
}
