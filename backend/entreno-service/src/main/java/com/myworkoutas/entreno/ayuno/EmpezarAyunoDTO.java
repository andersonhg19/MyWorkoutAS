package com.myworkoutas.entreno.ayuno;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.math.BigDecimal;
import java.time.Instant;

/** inicio NULL = ahora. Se puede poner antes, por si empezó a ayunar sin la app (hasta 48 h atrás). */
public record EmpezarAyunoDTO(
        @NotNull @Pattern(regexp = "12:12|14:10|16:8|18:6|20:4|23:1|libre") String protocolo,
        @NotNull @DecimalMin("1") @DecimalMax("72") BigDecimal metaHoras,
        Instant inicio) {
}
