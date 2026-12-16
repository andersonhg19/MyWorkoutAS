package com.myworkoutas.entreno.cuerpo;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface FotoRepository extends JpaRepository<Foto, UUID> {

    /** Sin los bytes: para listar. */
    interface Ficha {
        UUID getId();
        LocalDate getFecha();
        String getPose();
    }

    @Query("SELECT f.id AS id, f.fecha AS fecha, f.pose AS pose FROM Foto f "
            + "WHERE f.usuarioId = :usuario ORDER BY f.fecha, f.pose")
    List<Ficha> fichas(Long usuario);

    long countByUsuarioId(Long usuarioId);

    Optional<Foto> findByIdAndUsuarioId(UUID id, Long usuarioId);
}
