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
@RequestMapping("/v1/pausa")
@Tag(name = "Pausa")
public class PausaController {

    private final PausaService pausas;

    public PausaController(PausaService pausas) {
        this.pausas = pausas;
    }

    @Operation(summary = "Pausa la racha de 1 a 90 dias, hasta 7 dias atras")
    @PostMapping(value = "/save", produces = "application/json")
    public ResponseEntity<ResultDTO> guardar(@Valid @RequestBody PausaDTO dto) {
        return ResponseEntity.ok(new ResultDTO(pausas.guardar(usuarioActual(), dto)));
    }

    @Operation(summary = "Termina hoy la pausa activa")
    @PostMapping(value = "/terminar", produces = "application/json")
    public ResponseEntity<ResultDTO> terminar() {
        return ResponseEntity.ok(new ResultDTO(pausas.terminar(usuarioActual())));
    }
}
