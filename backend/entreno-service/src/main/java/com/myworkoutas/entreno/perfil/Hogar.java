package com.myworkoutas.entreno.perfil;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.time.ZoneId;
import java.util.UUID;

@Entity
@Table(name = "mwas_hogar")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Hogar {

    public static final ZoneId ZONA_POR_DEFECTO = ZoneId.of("America/Bogota");

    @Id
    private UUID id;
    private String nombre;
    private String zona;
    private String codigo;
    private Instant creation;

    public ZoneId zonaId() {
        return ZoneId.of(zona);
    }
}
