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

    @Operation(summary = "Corrige inicio y fin de un ayuno terminado (sin cruzarse con otro)")
    @PostMapping(value = "/editar/{id}", produces = "application/json")
    public ResponseEntity<ResultDTO> editar(@PathVariable UUID id, @Valid @RequestBody EditarAyunoDTO dto) {
        return ResponseEntity.ok(new ResultDTO(ayunos.editar(usuarioActual(), id, dto)));
    }

    @Operation(summary = "Anota un ayuno que se hizo sin la app (hasta 14 dias atras)")
    @PostMapping(value = "/olvidado", produces = "application/json")
    public ResponseEntity<ResultDTO> olvidado(@Valid @RequestBody OlvidadoDTO dto) {
        return ResponseEntity.ok(new ResultDTO(ayunos.olvidado(usuarioActual(), dto)));
    }

    @Operation(summary = "Anota una comida; no empieza ni termina el ayuno")
    @PostMapping(value = "/comida/crear", produces = "application/json")
    public ResponseEntity<ResultDTO> comida(@Valid @RequestBody NuevaComidaDTO dto) {
        return ResponseEntity.ok(new ResultDTO(ayunos.anotarComida(usuarioActual(), dto)));
    }

    @Operation(summary = "Borra una comida anotada")
    @PostMapping(value = "/comida/delete/{id}", produces = "application/json")
    public ResponseEntity<ResultDTO> borrarComida(@PathVariable UUID id) {
        return ResponseEntity.ok(new ResultDTO(ayunos.borrarComida(usuarioActual(), id)));
    }

    @Operation(summary = "Voy a comer: termina el ayuno en marcha y abre la comida")
    @PostMapping(value = "/comer/empezar", produces = "application/json")
    public ResponseEntity<ResultDTO> voyAComer(@Valid @RequestBody(required = false) ComerDTO dto) {
        return ResponseEntity.ok(new ResultDTO(ayunos.voyAComer(usuarioActual(), dto)));
    }

    @Operation(summary = "Termine de comer: cierra la comida y empieza un ayuno automatico")
    @PostMapping(value = "/comer/terminar", produces = "application/json")
    public ResponseEntity<ResultDTO> termine(@Valid @RequestBody(required = false) ComerDTO dto) {
        return ResponseEntity.ok(new ResultDTO(ayunos.termine(usuarioActual(), dto)));
    }

    @Operation(summary = "Deshace el ultimo Voy a comer o Termine de comer (hasta 2 h)")
    @PostMapping(value = "/comer/deshacer", produces = "application/json")
    public ResponseEntity<ResultDTO> deshacer() {
        return ResponseEntity.ok(new ResultDTO(ayunos.deshacer(usuarioActual())));
    }

    @Operation(summary = "Anota una comida que no se marco, con inicio y fin (hasta 7 dias)")
    @PostMapping(value = "/comida/pasada", produces = "application/json")
    public ResponseEntity<ResultDTO> comidaPasada(@Valid @RequestBody EditarComidaDTO dto) {
        return ResponseEntity.ok(new ResultDTO(ayunos.comidaPasada(usuarioActual(), dto, null)));
    }

    @Operation(summary = "Corrige inicio y fin de una comida cerrada")
    @PostMapping(value = "/comida/editar/{id}", produces = "application/json")
    public ResponseEntity<ResultDTO> editarComida(@PathVariable UUID id, @Valid @RequestBody EditarComidaDTO dto) {
        return ResponseEntity.ok(new ResultDTO(ayunos.editarComida(usuarioActual(), id, dto)));
    }

    @Operation(summary = "Guarda el horario habitual: protocolo y hora local a la que suele empezar")
    @PostMapping(value = "/horario/guardar", produces = "application/json")
    public ResponseEntity<ResultDTO> horario(@Valid @RequestBody HorarioAyunoDTO dto) {
        return ResponseEntity.ok(new ResultDTO(ayunos.guardarHorario(usuarioActual(), dto)));
    }

    @Operation(summary = "Quita el horario habitual")
    @PostMapping(value = "/horario/delete", produces = "application/json")
    public ResponseEntity<ResultDTO> quitarHorario() {
        return ResponseEntity.ok(new ResultDTO(ayunos.quitarHorario(usuarioActual())));
    }

    @Operation(summary = "Borra un ayuno del historial")
    @PostMapping(value = "/delete/{id}", produces = "application/json")
    public ResponseEntity<ResultDTO> borrar(@PathVariable UUID id) {
        return ResponseEntity.ok(new ResultDTO(ayunos.borrar(usuarioActual(), id)));
    }
}
