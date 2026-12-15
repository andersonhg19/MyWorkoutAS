package com.myworkoutas.entreno.aviso;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.Map;

/** Manda avisos por ntfy. El texto pasa por un servidor ajeno: nunca lleva nombre ni datos de salud. */
@Slf4j
@Component
public class Cartero {

    private final RestClient ntfy;
    private final boolean habilitado;

    public Cartero(@Qualifier("clienteDeAvisos") RestClient ntfy,
                   @Value("${mwas.avisos.habilitados:true}") boolean habilitado) {
        this.ntfy = ntfy;
        this.habilitado = habilitado;
    }

    /** @return si el servidor de avisos lo acepto. Que no salga nunca debe impedir un entreno. */
    public boolean enviar(String tema, String titulo, String mensaje, int prioridad) {
        if (!habilitado) return false;
        try {
            ntfy.post().uri("/").contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("topic", tema, "title", titulo, "message", mensaje, "priority", prioridad))
                    .retrieve().toBodilessEntity();
            return true;
        } catch (RuntimeException e) {
            log.warn("El aviso no salio: {}", e.getClass().getSimpleName());
            return false;
        }
    }
}
