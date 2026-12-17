package com.myworkoutas.entreno.ciclo;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "mwas_ciclo")
@Getter
@Setter
@NoArgsConstructor
public class DiaDeCiclo {

    @Id
    private UUID id;

    @jakarta.persistence.Column(name = "usuario_id")
    private Long usuarioId;

    private LocalDate fecha;

    /** 0 sin regla, 1 leve, 2 media, 3 abundante. */
    private Integer regla;

    @JdbcTypeCode(SqlTypes.JSON)
    private List<String> sintomas;

    /** 1 muy baja a 5 muy alta; null si no la dijo. */
    private Integer energia;

    private Instant creation;
}
