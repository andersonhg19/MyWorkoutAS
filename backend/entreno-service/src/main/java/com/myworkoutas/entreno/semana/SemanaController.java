package com.myworkoutas.entreno.semana;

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
@RequestMapping("/v1/semana")
@Tag(name = "Semana")
public class SemanaController {

    private final SemanaService semanas;

    public SemanaController(SemanaService semanas) {
        this.semanas = semanas;
    }

    @Operation(summary = "Mi semana, racha y ultimas semanas")
    @PostMapping(value = "/mia", produces = "application/json")
    public ResponseEntity<ResultDTO> mia() {
        return ResponseEntity.ok(new ResultDTO(semanas.mia(usuarioActual())));
    }

    @Operation(summary = "Usa un protector para el dia de hoy")
    @PostMapping(value = "/protector", produces = "application/json")
    public ResponseEntity<ResultDTO> proteger() {
        return ResponseEntity.ok(new ResultDTO(semanas.proteger(usuarioActual())));
    }

    @Operation(summary = "Devuelve el protector usado hoy")
    @PostMapping(value = "/protector/quitar", produces = "application/json")
    public ResponseEntity<ResultDTO> desproteger() {
        return ResponseEntity.ok(new ResultDTO(semanas.desproteger(usuarioActual())));
    }

    @Operation(summary = "Anota las medallas ganadas: cada una nueva da un protector")
    @PostMapping(value = "/medallas", produces = "application/json")
    public ResponseEntity<ResultDTO> medallas(@Valid @RequestBody MedallasDTO dto) {
        return ResponseEntity.ok(new ResultDTO(semanas.medallas(usuarioActual(), dto.medallas())));
    }

    @Operation(summary = "Tabla de la casa y reto juntos")
    @PostMapping(value = "/casa", produces = "application/json")
    public ResponseEntity<ResultDTO> casa() {
        return ResponseEntity.ok(new ResultDTO(semanas.casa(usuarioActual())));
    }
}
