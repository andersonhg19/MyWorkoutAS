package com.myworkoutas.entreno.cuenta;

import com.myworkoutas.entreno.dto.ResultDTO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import static com.myworkoutas.entreno.util.SecurityUtils.usuarioActual;

@RestController
@RequestMapping("/v1/cuenta")
@Tag(name = "Cuenta")
public class CuentaController {

    private final CuentaService cuentas;

    public CuentaController(CuentaService cuentas) {
        this.cuentas = cuentas;
    }

    @Operation(summary = "Todos mis datos, para llevarmelos. Las fotos van sin imagen: se piden con /cuerpo/foto/get")
    @PostMapping(value = "/exportar", produces = "application/json")
    public ResponseEntity<ResultDTO> exportar() {
        return ResponseEntity.ok(new ResultDTO(cuentas.exportar(usuarioActual())));
    }

    @Operation(summary = "Borra mis datos y mi cuenta para siempre. Exige la contrasena")
    @PostMapping(value = "/borrar", produces = "application/json")
    public ResponseEntity<ResultDTO> borrar(
            @Parameter(hidden = true) @RequestHeader(HttpHeaders.AUTHORIZATION) String autorizacion,
            @Valid @RequestBody BorrarCuentaDTO dto) {
        return ResponseEntity.ok(cuentas.borrar(usuarioActual(), autorizacion, dto.clave()));
    }
}
