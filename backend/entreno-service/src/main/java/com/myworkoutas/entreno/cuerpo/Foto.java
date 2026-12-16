package com.myworkoutas.entreno.cuerpo;

import jakarta.persistence.Basic;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "mwas_foto")
@Getter
@Setter
@NoArgsConstructor
public class Foto {

    @Id
    private UUID id;

    @Column(name = "usuario_id")
    private Long usuarioId;

    private LocalDate fecha;
    private String pose;
    private String tipo;

    /** La imagen pesa: solo se carga al pedir esa foto. */
    @Basic(fetch = FetchType.LAZY)
    @Column(columnDefinition = "bytea")
    private byte[] datos;

    private Instant creation;
}
