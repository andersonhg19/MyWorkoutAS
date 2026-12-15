package com.myworkoutas.entreno.semana;

import com.myworkoutas.entreno.motivacion.Reglas;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "mwas_pausa")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class PausaDeRacha {

    static final String LESION = "lesion";

    @Id
    private UUID id;

    @Column(name = "usuario_id")
    private Long usuarioId;

    private LocalDate desde;
    private LocalDate hasta;
    private String motivo;
    private Instant creation;

    Reglas.Pausa regla() {
        return new Reglas.Pausa(desde, hasta, LESION.equals(motivo));
    }
}
