package com.myworkoutas.entreno.ayuno;

import com.myworkoutas.entreno.dto.ResultDTO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

import static com.myworkoutas.entreno.util.SecurityUtils.usuarioActual;

@RestController
@RequestMapping("/v1/ayuno")
@Tag(name = "Ayuno")
public class AyunoController {

    private final AyunoService ayunos;

    public AyunoController(AyunoService ayunos) {
        this.ayunos = ayunos;
    }

    @Operation(summary = "Mi ayuno abierto y los ultimos terminados")
    @PostMapping(value = "/mio", produces = "application/json")
    public ResponseEntity<ResultDTO> mio() {
        return ResponseEntity.ok(new ResultDTO(ayunos.mios(usuarioActual())));
    }

    @Operation(summary = "Empieza un ayuno (inicio opcional, hasta 48 h atras)")
    @PostMapping(value = "/empezar", produces = "application/json")
    public ResponseEntity<ResultDTO> empezar(@Valid @RequestBody EmpezarAyunoDTO dto) {
        return ResponseEntity.ok(new ResultDTO(ayunos.empezar(usuarioActual(), dto)));
    }

    @Operation(summary = "Termina el ayuno abierto; con menos de 1 h se descarta y devuelve null")
    @PostMapping(value = "/terminar", produces = "application/json")
    public ResponseEntity<ResultDTO> terminar(@RequestBody(required = false) HoraDTO dto) {
        return ResponseEntity.ok(new ResultDTO(ayunos.terminar(usuarioActual(), dto)));
    }

    @Operation(summary = "Cambia la hora de inicio del ayuno abierto")
    @PostMapping(value = "/inicio", produces = "application/json")
    public ResponseEntity<ResultDTO> inicio(@RequestBody HoraDTO dto) {
        return ResponseEntity.ok(new ResultDTO(ayunos.cambiarInicio(usuarioActual(), dto)));
    }

    @Operation(summary = "Descarta el ayuno abierto: no cuenta")
    @PostMapping(value = "/descartar", produces = "application/json")
    public ResponseEntity<ResultDTO> descartar() {
        return ResponseEntity.ok(new ResultDTO(ayunos.descartar(usuarioActual())));
    }

    @Operation(summary = "Borra un ayuno del historial")
    @PostMapping(value = "/delete/{id}", produces = "application/json")
    public ResponseEntity<ResultDTO> borrar(@PathVariable UUID id) {
        return ResponseEntity.ok(new ResultDTO(ayunos.borrar(usuarioActual(), id)));
    }
}
