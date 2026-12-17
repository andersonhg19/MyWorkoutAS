package com.myworkoutas.entreno.ciclo;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface DiaDeCicloRepository extends JpaRepository<DiaDeCiclo, UUID> {

    List<DiaDeCiclo> findByUsuarioIdAndFechaGreaterThanEqualOrderByFechaAsc(Long usuarioId, LocalDate desde);

    Optional<DiaDeCiclo> findByUsuarioIdAndFecha(Long usuarioId, LocalDate fecha);
}
