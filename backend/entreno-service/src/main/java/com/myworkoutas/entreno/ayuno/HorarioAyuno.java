package com.myworkoutas.entreno.ayuno;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "mwas_horario_ayuno")
@Getter
@Setter
@NoArgsConstructor
public class HorarioAyuno {

    @Id
    @Column(name = "usuario_id")
    private Long usuarioId;

    private String protocolo;
    private BigDecimal metaHoras;
    /** Hora local HH:MM a la que suele empezar (al terminar de cenar). */
    private String inicioLocal;
    private Instant actualizado;
}
