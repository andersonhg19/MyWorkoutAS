package com.myworkoutas.entreno.perfil;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

@Entity
@Table(name = "mwas_perfil")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Perfil {

    @Id
    @Column(name = "usuario_id")
    private Long usuarioId;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "hogar_id")
    private Hogar hogar;

    private String nombre;
    private Integer nacimiento;

    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(length = 1)
    private String sexo;

    @Column(name = "peso_kg")
    private BigDecimal pesoKg;

    @Column(name = "altura_cm")
    private Integer alturaCm;

    @Column(name = "vel_max")
    private BigDecimal velMax;

    @Column(name = "incl_max")
    private BigDecimal inclMax;

    @Column(name = "dias_semana")
    private Integer diasSemana;

    @Column(name = "en_tabla")
    private Boolean enTabla;

    @JdbcTypeCode(SqlTypes.JSON)
    private JsonNode entreno;

    @JdbcTypeCode(SqlTypes.JSON)
    private JsonNode plan;

    /** Primer dia con la app: las semanas anteriores no existen para la racha. */
    private LocalDate llegada;

    private Instant creation;

    @Column(name = "last_update")
    private Instant lastUpdate;

    public ZoneId zona() {
        return hogar == null ? Hogar.ZONA_POR_DEFECTO : hogar.zonaId();
    }
}
