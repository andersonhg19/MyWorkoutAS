package com.myworkoutas.entreno.ayuno;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AyunoRepository extends JpaRepository<Ayuno, UUID> {

    Optional<Ayuno> findByUsuarioIdAndFinIsNull(Long usuarioId);

    Optional<Ayuno> findFirstByUsuarioIdAndFinNotNullOrderByFinDesc(Long usuarioId);

    List<Ayuno> findTop90ByUsuarioIdAndFinNotNullOrderByInicioDesc(Long usuarioId);

    Optional<Ayuno> findByIdAndUsuarioId(UUID id, Long usuarioId);
}
