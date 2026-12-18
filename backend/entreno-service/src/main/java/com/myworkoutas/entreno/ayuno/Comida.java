package com.myworkoutas.entreno.ayuno;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

/** Una marca de "comi": para llevar el control de la ventana, no para mover el ayuno. */
@Entity
@Table(name = "mwas_comida")
@Getter
@Setter
@NoArgsConstructor
public class Comida {

    @Id
    private UUID id;

    @Column(name = "usuario_id")
    private Long usuarioId;

    private Instant momento;
    private String tipo;
    private String nota;
    private Instant creation;
}
