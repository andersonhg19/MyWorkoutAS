package com.myworkoutas.entreno.ciclo;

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

import java.time.LocalDate;

import static com.myworkoutas.entreno.util.SecurityUtils.usuarioActual;

@RestController
@RequestMapping("/v1/ciclo")
@Tag(name = "Ciclo")
public class CicloController {

    private final CicloService ciclo;

    public CicloController(CicloService ciclo) {
        this.ciclo = ciclo;
    }

    @Operation(summary = "Guarda la regla, los sintomas y la energia de un dia; el mismo dia se reemplaza")
    @PostMapping(value = "/dia/save", produces = "application/json")
    public ResponseEntity<ResultDTO> guardar(@Valid @RequestBody DiaDeCicloDTO dto) {
        return ResponseEntity.ok(new ResultDTO(ciclo.guardar(usuarioActual(), dto)));
    }

    @Operation(summary = "Mis dias del ciclo de los ultimos 400 dias, del mas viejo al mas nuevo")
    @PostMapping(value = "/dia/all", produces = "application/json")
    public ResponseEntity<ResultDTO> todos() {
        return ResponseEntity.ok(new ResultDTO(ciclo.todos(usuarioActual())));
    }

    @Operation(summary = "Borra el registro de un dia")
    @PostMapping(value = "/dia/delete/{fecha}", produces = "application/json")
    public ResponseEntity<ResultDTO> borrar(@PathVariable LocalDate fecha) {
        return ResponseEntity.ok(new ResultDTO(ciclo.borrar(usuarioActual(), fecha)));
    }
}
