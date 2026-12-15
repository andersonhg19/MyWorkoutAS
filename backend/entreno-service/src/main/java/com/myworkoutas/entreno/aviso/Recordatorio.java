package com.myworkoutas.entreno.aviso;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalTime;

@Entity
@Table(name = "mwas_recordatorio")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Recordatorio {

    @Id
    @Column(name = "usuario_id")
    private Long usuarioId;

    private Boolean activo;
    /** 1 = lunes … 7 = domingo, separados por coma. */
    private String dias;
    private LocalTime hora;
    private String que;

    @Column(name = "plan_b")
    private String planB;

    @Column(name = "sin_respuesta")
    private Integer sinRespuesta;

    @Column(name = "ultimo_envio")
    private LocalDate ultimoEnvio;
}
