package com.myworkoutas.entreno.cuerpo;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface MedidaRepository extends JpaRepository<Medida, UUID> {

    List<Medida> findByUsuarioIdOrderByFechaAsc(Long usuarioId);

    Optional<Medida> findByUsuarioIdAndFecha(Long usuarioId, LocalDate fecha);

    /** La ultima con peso: es la que manda en el perfil. */
    Optional<Medida> findFirstByUsuarioIdAndPesoKgNotNullOrderByFechaDesc(Long usuarioId);
}
