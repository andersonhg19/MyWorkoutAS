package com.myworkoutas.auth.language;

import com.myworkoutas.auth.dto.output.ResultDTO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Leer es publico (la pantalla de entrada tambien se traduce); escribir cuelga de /v1/admin y exige el rol. */
@RestController
@RequestMapping("/v1")
@Tag(name = "Language", description = "Idiomas y textos de la web")
public class IdiomasController {

    private final IdiomasService idiomas;

    public IdiomasController(IdiomasService idiomas) {
        this.idiomas = idiomas;
    }

    @Operation(summary = "Idiomas disponibles")
    @PostMapping(value = "/language/all", produces = "application/json")
    public ResponseEntity<ResultDTO> activos() {
        return ResponseEntity.ok(idiomas.activos());
    }

    @Operation(summary = "Textos de un idioma: { clave: texto }")
    @PostMapping(value = "/language/labels/{idioma}", produces = "application/json")
    public ResponseEntity<ResultDTO> etiquetas(@PathVariable String idioma) {
        return ResponseEntity.ok(idiomas.etiquetas(idioma));
    }

    @Operation(summary = "Crea o cambia un texto. Requiere rol ADMIN")
    @PostMapping(value = "/admin/language/save", produces = "application/json")
    public ResponseEntity<ResultDTO> guardar(@Valid @RequestBody EtiquetaSaveDTO dto) {
        return ResponseEntity.ok(idiomas.guardar(dto));
    }
}
