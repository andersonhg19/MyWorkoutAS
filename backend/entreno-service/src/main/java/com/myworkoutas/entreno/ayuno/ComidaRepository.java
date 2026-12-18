package com.myworkoutas.entreno.ayuno;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ComidaRepository extends JpaRepository<Comida, UUID> {

    List<Comida> findTop200ByUsuarioIdAndMomentoAfterOrderByMomentoDesc(Long usuarioId, Instant desde);

    Optional<Comida> findByIdAndUsuarioId(UUID id, Long usuarioId);
}
