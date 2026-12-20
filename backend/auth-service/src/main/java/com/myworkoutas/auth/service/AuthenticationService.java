package com.myworkoutas.auth.service;

import com.myworkoutas.auth.dto.input.AuthenticationRequest;
import com.myworkoutas.auth.dto.input.AuthenticationResponse;

public interface AuthenticationService {

    default AuthenticationResponse authenticate(AuthenticationRequest request) {
        return authenticate(request, null);
    }

    /** @param origen dispositivo de origen (ver OrigenDeLaPeticion); null = desconocido */
    AuthenticationResponse authenticate(AuthenticationRequest request, String origen);

    /**
     * Token nuevo para la sesion del token actual (QA SE-02: tokens cortos con
     * renovacion). Conserva el sid, para que cerrar la sesion la cierre entera. Vacio si la cuenta ya no esta activa.
     */
    java.util.Optional<AuthenticationResponse> renovar(Long userId, String sid);
}
