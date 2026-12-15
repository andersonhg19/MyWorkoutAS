package com.myworkoutas.entreno.perfil;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

/** Entra y sale igual. {@code plan} y {@code casa} solo salen: cada uno tiene su endpoint. */
public record PerfilDTO(
        @NotBlank @Size(max = 60) String nombre,
        @NotNull @Min(1920) @Max(2015) Integer nacimiento,
        @NotNull @Pattern(regexp = "[MFX]") String sexo,
        @NotNull @DecimalMin("25") @DecimalMax("300") BigDecimal pesoKg,
        @NotNull @Min(100) @Max(250) Integer alturaCm,
        @NotNull @DecimalMin("1") @DecimalMax("25") BigDecimal velMax,
        @NotNull @DecimalMin("0") @DecimalMax("25") BigDecimal inclMax,
        @NotNull @Min(2) @Max(5) Integer diasSemana,
        @NotNull Boolean enTabla,
        @NotNull JsonNode entreno,
        JsonNode plan,
        CasaDTO casa) {

    static PerfilDTO de(Perfil p) {
        return new PerfilDTO(p.getNombre(), p.getNacimiento(), p.getSexo(), p.getPesoKg(), p.getAlturaCm(),
                p.getVelMax(), p.getInclMax(), p.getDiasSemana(), p.getEnTabla(), p.getEntreno(), p.getPlan(),
                p.getHogar() == null ? null : CasaDTO.de(p.getHogar()));
    }
}
