package com.myworkoutas.entreno.perfil;

import com.myworkoutas.entreno.dto.ResultDTO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import static com.myworkoutas.entreno.util.SecurityUtils.usuarioActual;

@RestController
@RequestMapping("/v1/casa")
@Tag(name = "Casa")
public class CasaController {

    private final PerfilService perfiles;

    public CasaController(PerfilService perfiles) {
        this.perfiles = perfiles;
    }

    @Operation(summary = "Crea una casa")
    @PostMapping(value = "/save", produces = "application/json")
    public ResponseEntity<ResultDTO> crear(@Valid @RequestBody CasaNuevaDTO dto) {
        return ResponseEntity.ok(new ResultDTO(perfiles.crearCasa(usuarioActual(), dto)));
    }

    @Operation(summary = "Entra a una casa con su codigo")
    @PostMapping(value = "/unirse", produces = "application/json")
    public ResponseEntity<ResultDTO> unirse(@Valid @RequestBody CodigoDTO dto) {
        return ResponseEntity.ok(new ResultDTO(perfiles.unirse(usuarioActual(), dto.codigo())));
    }

    @Operation(summary = "Cambia el codigo de invitacion")
    @PostMapping(value = "/codigo", produces = "application/json")
    public ResponseEntity<ResultDTO> codigo() {
        return ResponseEntity.ok(new ResultDTO(perfiles.codigoNuevo(usuarioActual())));
    }

    @Operation(summary = "Sale de la casa; el historial queda con la persona")
    @PostMapping(value = "/salir", produces = "application/json")
    public ResponseEntity<ResultDTO> salir() {
        return ResponseEntity.ok(new ResultDTO(perfiles.salir(usuarioActual())));
    }
}
