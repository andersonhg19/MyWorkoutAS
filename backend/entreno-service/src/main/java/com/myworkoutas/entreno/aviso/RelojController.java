package com.myworkoutas.entreno.aviso;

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
@RequestMapping("/v1/reloj")
@Tag(name = "Reloj")
public class RelojController {

    private final CanalService canales;

    public RelojController(CanalService canales) {
        this.canales = canales;
    }

    @Operation(summary = "Si el reloj esta vinculado y cuando arranco por ultima vez")
    @PostMapping(value = "/estado", produces = "application/json")
    public ResponseEntity<ResultDTO> estado() {
        return ResponseEntity.ok(new ResultDTO(canales.estado(usuarioActual())));
    }

    @Operation(summary = "Crea (o renueva) el canal privado de esta persona")
    @PostMapping(value = "/vincular", produces = "application/json")
    public ResponseEntity<ResultDTO> vincular() {
        return ResponseEntity.ok(new ResultDTO(canales.vincular(usuarioActual())));
    }

    @Operation(summary = "Apaga el reloj y los avisos")
    @PostMapping(value = "/desvincular", produces = "application/json")
    public ResponseEntity<ResultDTO> desvincular() {
        return ResponseEntity.ok(new ResultDTO(canales.desvincular(usuarioActual())));
    }

    @Operation(summary = "Pide al reloj que empiece a grabar")
    @PostMapping(value = "/empezar", produces = "application/json")
    public ResponseEntity<ResultDTO> empezar(@Valid @RequestBody EmpezarDTO dto) {
        return ResponseEntity.ok(new ResultDTO(canales.empezar(usuarioActual(), dto.tipo())));
    }
}
