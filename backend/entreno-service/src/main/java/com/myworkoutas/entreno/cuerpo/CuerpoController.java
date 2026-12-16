package com.myworkoutas.entreno.cuerpo;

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
import java.util.UUID;

import static com.myworkoutas.entreno.util.SecurityUtils.usuarioActual;

@RestController
@RequestMapping("/v1/cuerpo")
@Tag(name = "Cuerpo")
public class CuerpoController {

    private final CuerpoService cuerpo;

    public CuerpoController(CuerpoService cuerpo) {
        this.cuerpo = cuerpo;
    }

    @Operation(summary = "Guarda peso y medidas del dia; el mismo dia se reemplaza")
    @PostMapping(value = "/medida/save", produces = "application/json")
    public ResponseEntity<ResultDTO> guardar(@Valid @RequestBody MedidaDTO dto) {
        return ResponseEntity.ok(new ResultDTO(cuerpo.guardar(usuarioActual(), dto)));
    }

    @Operation(summary = "Mi historial de peso y medidas, del mas viejo al mas nuevo")
    @PostMapping(value = "/medida/all", produces = "application/json")
    public ResponseEntity<ResultDTO> todas() {
        return ResponseEntity.ok(new ResultDTO(cuerpo.todas(usuarioActual())));
    }

    @Operation(summary = "Borra la medida de un dia")
    @PostMapping(value = "/medida/delete/{fecha}", produces = "application/json")
    public ResponseEntity<ResultDTO> borrar(@PathVariable LocalDate fecha) {
        return ResponseEntity.ok(new ResultDTO(cuerpo.borrar(usuarioActual(), fecha)));
    }

    @Operation(summary = "Sube una foto de progreso (base64, hasta 1 MB)")
    @PostMapping(value = "/foto/save", produces = "application/json")
    public ResponseEntity<ResultDTO> guardarFoto(@Valid @RequestBody FotoDTO dto) {
        return ResponseEntity.ok(new ResultDTO(cuerpo.guardarFoto(usuarioActual(), dto)));
    }

    @Operation(summary = "Mis fotos, sin la imagen")
    @PostMapping(value = "/foto/all", produces = "application/json")
    public ResponseEntity<ResultDTO> fotos() {
        return ResponseEntity.ok(new ResultDTO(cuerpo.fotos(usuarioActual())));
    }

    @Operation(summary = "Una foto con su imagen")
    @PostMapping(value = "/foto/get/{id}", produces = "application/json")
    public ResponseEntity<ResultDTO> foto(@PathVariable UUID id) {
        return ResponseEntity.ok(new ResultDTO(cuerpo.foto(usuarioActual(), id)));
    }

    @Operation(summary = "Borra una foto")
    @PostMapping(value = "/foto/delete/{id}", produces = "application/json")
    public ResponseEntity<ResultDTO> borrarFoto(@PathVariable UUID id) {
        return ResponseEntity.ok(new ResultDTO(cuerpo.borrarFoto(usuarioActual(), id)));
    }
}
