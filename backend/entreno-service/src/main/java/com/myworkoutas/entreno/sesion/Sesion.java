package com.myworkoutas.entreno.sesion;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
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
@Table(name = "mwas_sesion")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Sesion {

    @Id
    private UUID id;

    @Column(name = "usuario_id")
    private Long usuarioId;

    private Instant inicio;
    private Instant fin;

    @Column(name = "dia_local")
    private LocalDate diaLocal;

    private Integer segundos;

    @Column(name = "distancia_m")
    private Integer distanciaM;

    @Column(name = "desnivel_m")
    private Integer desnivelM;

    private Integer kcal;

    /** Estimados por cadencia; null en fuerza y en entrenos viejos. */
    private Integer pasos;

    /** Segundos a 3 MET o mas; null = se usan todos los segundos. */
    @Column(name = "segundos_activos")
    private Integer segundosActivos;

    @Column(name = "pulso_medio")
    private Integer pulsoMedio;

    @Column(name = "pulso_max")
    private Integer pulsoMax;

    private String nombre;

    @Column(name = "plan_ref")
    private String planRef;

    private Boolean manual;
    private String sensacion;

    @JdbcTypeCode(SqlTypes.JSON)
    private List<Muestra> muestras;

    private Boolean active;
    private Instant creation;

    @Column(name = "last_update")
    private Instant lastUpdate;
}
