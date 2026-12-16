package com.myworkoutas.entreno.diagnostico;

import com.myworkoutas.entreno.dto.ResultDTO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;


import static com.myworkoutas.entreno.util.SecurityUtils.usuarioActual;

/** Solo escribe en el log del servidor de la casa, para depurar la conexion con la cinta. No guarda nada. */
@Slf4j
@RestController
@RequestMapping("/v1/diagnostico")
@Tag(name = "Diagnostico")
public class BitacoraController {

    @Operation(summary = "Anota en el log del servidor lo que la web hablo con la cinta")
    @PostMapping(value = "/cinta", produces = "application/json")
    public ResponseEntity<ResultDTO> cinta(@Valid @RequestBody BitacoraDTO dto) {
        Long quien = usuarioActual();

        for (String linea : dto.lineas()) {
            /* Sin saltos de linea: nadie puede inventar lineas falsas en el log. */
            log.info("CINTA {} {}", quien, linea.replaceAll("[\\r\\n\\t]", " "));
        }
        return ResponseEntity.ok(new ResultDTO(dto.lineas().size()));
    }
}
