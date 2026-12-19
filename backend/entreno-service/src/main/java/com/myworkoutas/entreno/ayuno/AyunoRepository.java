package com.myworkoutas.entreno.ayuno;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AyunoRepository extends JpaRepository<Ayuno, UUID> {

    Optional<Ayuno> findByUsuarioIdAndFinIsNull(Long usuarioId);

    Optional<Ayuno> findFirstByUsuarioIdAndFinNotNullOrderByFinDesc(Long usuarioId);

    List<Ayuno> findTop90ByUsuarioIdAndFinNotNullOrderByInicioDesc(Long usuarioId);

    Optional<Ayuno> findByIdAndUsuarioId(UUID id, Long usuarioId);

    /** Cuantos ayunos de la persona (sin contar `id`) se cruzan con [inicio, fin). El abierto llega hasta ahora. */
    @Query("select count(a) from Ayuno a where a.usuarioId = :u and a.id <> :id"
            + " and a.inicio < :fin and (a.fin is null or a.fin > :inicio)")
    long cruces(@Param("u") Long usuario, @Param("id") UUID id, @Param("inicio") Instant inicio,
            @Param("fin") Instant fin);

    /** Los ayunos (abierto incluido, hasta ahora) que se cruzan con [inicio, fin). */
    @Query("select a from Ayuno a where a.usuarioId = :u and a.inicio < :fin and (a.fin is null or a.fin > :inicio)")
    List<Ayuno> queSeCruzan(@Param("u") Long usuario, @Param("inicio") Instant inicio, @Param("fin") Instant fin);
}
