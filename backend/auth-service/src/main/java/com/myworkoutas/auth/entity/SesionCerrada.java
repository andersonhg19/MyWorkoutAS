package com.myworkoutas.auth.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/** Una sesion que la persona cerro: su "sid" ya no vale (V10). */
@Entity
@Table(name = "mwas_auth_sesion_cerrada")
@Getter
@NoArgsConstructor
@AllArgsConstructor
public class SesionCerrada {

    @Id
    @Column(length = 36)
    private String sid;

    @Column(nullable = false)
    private LocalDateTime cerrada;
}
