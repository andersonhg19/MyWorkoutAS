package com.myworkoutas.entreno.ayuno;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ComidaRepository extends JpaRepository<Comida, UUID> {

    List<Comida> findTop200ByUsuarioIdAndMomentoAfterOrderByMomentoDesc(Long usuarioId, Instant desde);

    Optional<Comida> findByIdAndUsuarioId(UUID id, Long usuarioId);

    /** La comida en curso (sin fin), sin contar las bebidas sin calorias, que nacen cerradas. */
    Optional<Comida> findByUsuarioIdAndFinIsNull(Long usuarioId);

    /** La mas reciente que no es bebida sin calorias. */
    Optional<Comida> findFirstByUsuarioIdAndTipoNotOrderByMomentoDesc(Long usuarioId, String tipo);

    /** Comidas (no bebidas sin calorias) que se cruzan con [inicio, fin], sin contar `id`. */
    @Query("select count(c) from Comida c where c.usuarioId = :u and c.id <> :id and c.tipo <> 'sin_calorias'"
            + " and c.momento < :fin and (c.fin is null or c.fin > :inicio)")
    long cruces(@Param("u") Long usuario, @Param("id") UUID id, @Param("inicio") Instant inicio,
            @Param("fin") Instant fin);
}
