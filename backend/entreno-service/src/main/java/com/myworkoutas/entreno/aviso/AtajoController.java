package com.myworkoutas.entreno.aviso;

import com.myworkoutas.entreno.dto.ResultDTO;
import com.myworkoutas.entreno.util.CodigoError;
import com.myworkoutas.entreno.util.Mensajes;
import com.myworkoutas.entreno.enums.Message.Msj;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RestController;

/**
 * Lo que llama el Atajo del telefono. Sin sesion: el token de la ruta solo sirve para esto (marcar que el reloj
 * arranco y dejar pulso) y no permite leer nada.
 */
@RestController
@RequestMapping("/v1/atajo")
@Tag(name = "Atajo")
public class AtajoController {

    private final CanalService canales;
    private final Mensajes mensajes;

    public AtajoController(CanalService canales, Mensajes mensajes) {
        this.canales = canales;
        this.mensajes = mensajes;
    }

    /*
     * Inicio y fin aceptan GET: la automatizacion del iPhone usa "Obtener contenido de URL", que por defecto hace
     * GET. Asi la persona solo pega el enlace, sin cambiar el metodo. No es REST puro, pero el token de la ruta ya
     * es la autorizacion y repetirlo solo vuelve a marcar la misma hora.
     */
    @Operation(summary = "El reloj ya esta grabando")
    @RequestMapping(value = "/{token}/inicio", method = {RequestMethod.GET, RequestMethod.POST},
            produces = "application/json")
    public ResponseEntity<ResultDTO> inicio(@PathVariable String token) {
        return responder(canales.arranco(token));
    }

    @Operation(summary = "El reloj termino: la web que este entrenando para la cinta")
    @RequestMapping(value = "/{token}/fin", method = {RequestMethod.GET, RequestMethod.POST},
            produces = "application/json")
    public ResponseEntity<ResultDTO> fin(@PathVariable String token) {
        return responder(canales.termino(token));
    }

    @Operation(summary = "Pulso del entreno: una linea 'fecha ISO,latidos' por muestra")
    @PostMapping(value = "/{token}/pulso", consumes = "text/plain", produces = "application/json")
    public ResponseEntity<ResultDTO> pulso(@PathVariable String token, @RequestBody String texto) {
        return responder(canales.pulso(token, texto));
    }

    private ResponseEntity<ResultDTO> responder(boolean bien) {
        return ResponseEntity.ok(bien ? new ResultDTO(true)
                : new ResultDTO(false, mensajes.texto(Msj.entrenoNoEncontrado), CodigoError.NO_ENCONTRADO));
    }
}
