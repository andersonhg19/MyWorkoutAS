package com.myworkoutas.auth.dto.input;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** La contrasena de quien pide borrar su propia cuenta: con un telefono prestado y abierto no basta. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class BorrarCuentaDTO {

    @NotBlank(message = "es obligatorio")
    private String clave;
}
