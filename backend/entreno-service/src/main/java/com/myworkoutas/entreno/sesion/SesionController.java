package com.myworkoutas.entreno.sesion;

import com.myworkoutas.entreno.dto.PaginaDTO;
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
@RequestMapping("/v1/sesion")
@Tag(name = "Entrenos")
public class SesionController {

    private final SesionService sesiones;

    public SesionController(SesionService sesiones) {
        this.sesiones = sesiones;
    }

    @Operation(summary = "Guarda un entreno. Reenviar el mismo id no lo duplica")
    @PostMapping(value = "/save", produces = "application/json")
    public ResponseEntity<ResultDTO> guardar(@Valid @RequestBody SesionSaveDTO dto) {
        return ResponseEntity.ok(new ResultDTO(sesiones.guardar(usuarioActual(), dto)));
    }

    @Operation(summary = "Mi historial, del mas reciente al mas viejo")
    @PostMapping(value = "/all", produces = "application/json")
    public ResponseEntity<ResultDTO> historial(@Valid @RequestBody PaginaDTO dto) {
        return ResponseEntity.ok(new ResultDTO(sesiones.historial(usuarioActual(), dto)));
    }

    @Operation(summary = "Un entreno con sus muestras")
    @PostMapping(value = "/get/{id}", produces = "application/json")
    public ResponseEntity<ResultDTO> ver(@PathVariable UUID id) {
        return ResponseEntity.ok(new ResultDTO(sesiones.ver(usuarioActual(), id)));
    }

    @Operation(summary = "Como sento: facil, bien, cansancio o dolor")
    @PostMapping(value = "/sensacion/{id}", produces = "application/json")
    public ResponseEntity<ResultDTO> sensacion(@PathVariable UUID id, @Valid @RequestBody SensacionDTO dto) {
        return ResponseEntity.ok(new ResultDTO(sesiones.sensacion(usuarioActual(), id, dto.sensacion())));
    }

    @Operation(summary = "Borra un entreno")
    @PostMapping(value = "/delete/{id}", produces = "application/json")
    public ResponseEntity<ResultDTO> borrar(@PathVariable UUID id) {
        return ResponseEntity.ok(new ResultDTO(sesiones.borrar(usuarioActual(), id)));
    }
}
