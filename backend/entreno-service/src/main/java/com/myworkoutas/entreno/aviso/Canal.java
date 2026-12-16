package com.myworkoutas.entreno.aviso;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "mwas_canal")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Canal {

    @Id
    @Column(name = "usuario_id")
    private Long usuarioId;

    private String tema;

    @Column(name = "token_hash")
    private String tokenHash;

    @Column(name = "ultimo_aviso")
    private Instant ultimoAviso;

    @Column(name = "ultimo_arranque")
    private Instant ultimoArranque;

    @Column(name = "ultimo_fin")
    private Instant ultimoFin;

    private Instant creation;
}
