package com.myworkoutas.entreno.ayuno;

import java.util.List;

/** El ayuno abierto (o null) y los ultimos terminados, del mas nuevo al mas viejo. */
public record MisAyunosDTO(AyunoDTO activo, List<AyunoDTO> historial) {
}
