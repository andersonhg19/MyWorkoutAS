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
@RequestMapping("/v1/recordatorio")
@Tag(name = "Recordatorio")
public class RecordatorioController {

    private final RecordatorioService recordatorios;

    public RecordatorioController(RecordatorioService recordatorios) {
        this.recordatorios = recordatorios;
    }

    @Operation(summary = "Mi recordatorio (null si nunca lo puse)")
    @PostMapping(value = "/mio", produces = "application/json")
    public ResponseEntity<ResultDTO> mio() {
        return ResponseEntity.ok(new ResultDTO(recordatorios.mio(usuarioActual())));
    }

    @Operation(summary = "Guarda mi recordatorio")
    @PostMapping(value = "/save", produces = "application/json")
    public ResponseEntity<ResultDTO> guardar(@Valid @RequestBody RecordatorioDTO dto) {
        return ResponseEntity.ok(new ResultDTO(recordatorios.guardar(usuarioActual(), dto)));
    }
}
