package com.myworkoutas.entreno.security;

import jakarta.annotation.PostConstruct;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;

@NoArgsConstructor
@Getter
@Component
public class SecParams {

    @Value("${secret:}")
    private String secret;

    /** SECRET es obligatorio: sin el, el servicio no arranca (ver auth-service). */
    @PostConstruct
    void exigirSecreto() {
        exigir(secret);
    }

    static final int MINIMO_BYTES = 32;

    static void exigir(String secreto) {
        if (secreto == null || secreto.isBlank()) {
            throw new IllegalStateException(
                    "Falta la variable de entorno SECRET (clave para verificar los JWT). "
                            + "Definela en el .env antes de arrancar el servicio.");
        }
        /* HS256 usa 256 bits: una clave mas corta se puede adivinar probando, sin tocar el servidor. */
        if (secreto.getBytes(StandardCharsets.UTF_8).length < MINIMO_BYTES) {
            throw new IllegalStateException("SECRET es muy corta: usa al menos " + MINIMO_BYTES + " caracteres.");
        }
    }
}
