package com.myworkoutas.entreno.ayuno;

import java.util.List;

/** El ayuno abierto (o null), los ultimos terminados, las comidas de las ultimas 2 semanas y el horario (o null). */
public record MisAyunosDTO(AyunoDTO activo, List<AyunoDTO> historial, List<ComidaDTO> comidas, HorarioAyunoDTO horario) {
}
