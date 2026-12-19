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
import java.util.UUID;

@Entity
@Table(name = "mwas_ayuno")
@Getter
@Setter
@NoArgsConstructor
public class Ayuno {

    @Id
    private UUID id;

    @Column(name = "usuario_id")
    private Long usuarioId;

    private String protocolo;
    private BigDecimal metaHoras;
    private Instant inicio;
    /** NULL mientras sigue ayunando. */
    private Instant fin;
    private Instant creation;
    /** Empezo solo al terminar de comer. */
    private boolean automatico;
}
