package com.myworkoutas.entreno.cuerpo;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "mwas_medida")
@Getter
@Setter
@NoArgsConstructor
public class Medida {

    @Id
    private UUID id;

    @Column(name = "usuario_id")
    private Long usuarioId;

    private LocalDate fecha;
    private BigDecimal pesoKg;
    private BigDecimal cuelloCm;
    private BigDecimal pechoCm;
    private BigDecimal cinturaCm;
    private BigDecimal caderaCm;
    private BigDecimal brazoCm;
    private BigDecimal musloCm;
    private BigDecimal pantorrillaCm;
    private Instant creation;
}
