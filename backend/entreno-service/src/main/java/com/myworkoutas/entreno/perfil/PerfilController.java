package com.myworkoutas.entreno.perfil;

import com.fasterxml.jackson.databind.JsonNode;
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
@RequestMapping("/v1/perfil")
@Tag(name = "Perfil")
public class PerfilController {

    private final PerfilService perfiles;

    public PerfilController(PerfilService perfiles) {
        this.perfiles = perfiles;
    }

    @Operation(summary = "Mi perfil (null si falta)")
    @PostMapping(value = "/mio", produces = "application/json")
    public ResponseEntity<ResultDTO> mio() {
        return ResponseEntity.ok(new ResultDTO(perfiles.mio(usuarioActual())));
    }

    @Operation(summary = "Crea o cambia mi perfil. Los dias de meta rigen desde el lunes")
    @PostMapping(value = "/save", produces = "application/json")
    public ResponseEntity<ResultDTO> guardar(@Valid @RequestBody PerfilDTO dto) {
        return ResponseEntity.ok(new ResultDTO(perfiles.guardar(usuarioActual(), dto)));
    }

    @Operation(summary = "Guarda en que punto del plan voy; {} lo suelta")
    @PostMapping(value = "/plan", produces = "application/json")
    public ResponseEntity<ResultDTO> plan(@RequestBody JsonNode plan) {
        return ResponseEntity.ok(new ResultDTO(perfiles.guardarPlan(usuarioActual(), plan)));
    }
}
