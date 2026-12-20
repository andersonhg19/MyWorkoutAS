package com.myworkoutas.entreno.cuenta;

import com.myworkoutas.entreno.dto.ResultDTO;
import com.myworkoutas.entreno.enums.Message.Msj;
import com.myworkoutas.entreno.exception.ValidationException;
import com.myworkoutas.entreno.util.CodigoError;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.util.Map;

/** Pide a auth-service que borre la cuenta del token, con la contrasena de la persona (que aqui no se guarda). */
@Component
public class CuentaEnAuth {

    private static final String RUTA = "/myworkoutas/v1/auth/borrar-cuenta";

    private final RestClient auth;

    public CuentaEnAuth(@Qualifier("clienteDeCuentas") RestClient auth) {
        this.auth = auth;
    }

    /** @return lo que respondio auth: bien, clave equivocada, demasiados intentos... Si no responde, lanza. */
    public ResultDTO borrar(String autorizacion, String clave) {
        ResultDTO r;
        try {
            r = auth.post().uri(RUTA).header(HttpHeaders.AUTHORIZATION, autorizacion)
                    .contentType(MediaType.APPLICATION_JSON).body(Map.of("clave", clave))
                    .retrieve().body(ResultDTO.class);
        } catch (RestClientException e) {
            r = null;
        }
        if (r == null) throw new ValidationException(Msj.cuentaNoBorrada, CodigoError.SERVICIO_NO_DISPONIBLE);
        return r;
    }
}
