package com.myworkoutas.entreno.cuenta;

import jakarta.validation.constraints.NotBlank;

/** La contrasena de quien borra su propia cuenta. */
public record BorrarCuentaDTO(@NotBlank String clave) {

    /** Nunca la clave en un log. */
    @Override
    public String toString() {
        return "BorrarCuentaDTO[clave=***]";
    }
}
