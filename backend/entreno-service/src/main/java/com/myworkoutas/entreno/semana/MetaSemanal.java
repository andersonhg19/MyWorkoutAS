package com.myworkoutas.entreno.semana;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.io.Serializable;
import java.time.LocalDate;

/** La meta queda fija el lunes: bajarla a mitad de semana no sirve para ganar. */
@Entity
@Table(name = "mwas_meta")
@IdClass(MetaSemanal.Clave.class)
@Getter
@NoArgsConstructor
@AllArgsConstructor
public class MetaSemanal {

    @Id
    @Column(name = "usuario_id")
    private Long usuarioId;

    @Id
    @Column(name = "vigente_desde")
    private LocalDate vigenteDesde;

    private Integer dias;
    private Integer minutos;

    @NoArgsConstructor
    @AllArgsConstructor
    @EqualsAndHashCode
    public static class Clave implements Serializable {
        private Long usuarioId;
        private LocalDate vigenteDesde;
    }
}
