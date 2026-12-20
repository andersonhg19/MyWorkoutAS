package com.myworkoutas.auth.controller;

import com.myworkoutas.auth.dto.input.BorrarCuentaDTO;
import com.myworkoutas.auth.dto.output.ResultDTO;
import com.myworkoutas.auth.enums.Message.Msj;
import com.myworkoutas.auth.security.DemasiadosIntentosException;
import com.myworkoutas.auth.security.JWTAuthorizationFilter;
import com.myworkoutas.auth.security.OrigenDeLaPeticion;
import com.myworkoutas.auth.service.SesionesService;
import com.myworkoutas.auth.util.Mensajes;
import com.myworkoutas.auth.util.SecurityUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Todo sale del propio token: ninguna ruta recibe de quien es la sesion o la cuenta. */
@RestController
@RequestMapping("/v1/auth")
@Tag(name = "Sesiones")
public class SesionesController {

    private final SesionesService sesiones;
    private final Mensajes mensajes;
    private final int proxiesConfiables;

    public SesionesController(SesionesService sesiones, Mensajes mensajes,
                              @Value("${mwas.login.proxies-confiables:2}") int proxiesConfiables) {
        this.sesiones = sesiones;
        this.mensajes = mensajes;
        this.proxiesConfiables = proxiesConfiables;
    }

    @Operation(summary = "Cierra la sesion de este dispositivo; las demas siguen")
    @PostMapping(value = "/salir", produces = "application/json")
    public ResponseEntity<ResultDTO> salir(@Parameter(hidden = true)
            @RequestAttribute(name = JWTAuthorizationFilter.ATRIBUTO_SID, required = false) String sid) {
        return ResponseEntity.ok(sesiones.salir(SecurityUtils.getAuthenticatedUserId(), sid));
    }

    @Operation(summary = "Cierra mi sesion en todos los dispositivos, incluido este")
    @PostMapping(value = "/salir-de-todo", produces = "application/json")
    public ResponseEntity<ResultDTO> salirDeTodo() {
        return ResponseEntity.ok(sesiones.salirDeTodo(SecurityUtils.getAuthenticatedUserId()));
    }

    @Operation(summary = "Borra mi cuenta para siempre",
            description = "Exige la contrasena. Lo llama entreno-service despues de borrar los datos de la persona.")
    @PostMapping(value = "/borrar-cuenta", produces = "application/json")
    public ResponseEntity<ResultDTO> borrar(@Valid @RequestBody BorrarCuentaDTO dto, HttpServletRequest http) {
        try {
            return ResponseEntity.ok(sesiones.borrarCuenta(SecurityUtils.getAuthenticatedUserId(), dto.getClave(),
                    OrigenDeLaPeticion.de(http, proxiesConfiables)));
        } catch (BadCredentialsException e) {
            return ResponseEntity.ok(new ResultDTO(false, mensajes.texto(Msj.claveIncorrecta), 101));
        } catch (DemasiadosIntentosException e) {
            return ResponseEntity.ok(new ResultDTO(false, AuthenticationController.DEMASIADOS_INTENTOS, 429));
        }
    }
}
