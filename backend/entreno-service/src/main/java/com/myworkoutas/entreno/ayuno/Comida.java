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

/** Una comida: de "Voy a comer" (momento) a "Terminé de comer" (fin; NULL = comiendo). Ver documentación/ayuno-comidas.md. */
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
    private Instant fin;
    /** Se cerro sola a las 2 h, con fin estimado. */
    private boolean finAuto;
    /** Se marco solo "Terminé": la hora de inicio es estimada o desconocida. */
    private boolean sinInicio;
    private String tipo;
    private String nota;
    private Instant creation;
    private Instant actualizado;

    /* Foto del ayuno que esta comida corto, para deshacer el toque. */
    private UUID cortoAyunoId;
    private Instant cortoInicio;
    private java.math.BigDecimal cortoMeta;
    private String cortoProtocolo;
    private Boolean cortoAutomatico;
}
