package com.myworkoutas.entreno.sesion;

import com.myworkoutas.entreno.motivacion.Reglas;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SesionRepository extends JpaRepository<Sesion, UUID> {

    Optional<Sesion> findByIdAndUsuarioIdAndActiveTrue(UUID id, Long usuarioId);

    /** Sin las muestras: el historial no las usa y pesan. */
    @Query("""
            SELECT new com.myworkoutas.entreno.sesion.SesionDTO(s.id, s.inicio, s.fin, s.diaLocal, s.segundos,
                s.distanciaM, s.desnivelM, s.kcal, s.pulsoMedio, s.pulsoMax, s.nombre, s.planRef, s.manual,
                s.sensacion, NULL, s.pasos, s.segundosActivos)
            FROM Sesion s WHERE s.usuarioId = :usuario AND s.active = TRUE ORDER BY s.inicio DESC""")
    Page<SesionDTO> historial(Long usuario, Pageable pagina);

    @Query("""
            SELECT new com.myworkoutas.entreno.motivacion.Reglas$Entreno(s.inicio, s.fin, s.diaLocal,
                s.segundos, s.manual, COALESCE(s.kcal, 0), COALESCE(s.pasos, 0), COALESCE(s.distanciaM, 0))
            FROM Sesion s WHERE s.usuarioId = :usuario AND s.active = TRUE AND s.diaLocal >= :desde""")
    List<Reglas.Entreno> paraReglas(Long usuario, LocalDate desde);

    @Query("SELECT COUNT(s) > 0 FROM Sesion s WHERE s.usuarioId = :usuario AND s.active = TRUE "
            + "AND s.inicio BETWEEN :desde AND :hasta")
    boolean huboEntre(Long usuario, Instant desde, Instant hasta);

    /** El entreno en el que cae ese rato, para pegarle el pulso del reloj. */
    @Query("SELECT s FROM Sesion s WHERE s.usuarioId = :usuario AND s.active = TRUE "
            + "AND s.inicio < :fin AND s.fin > :inicio ORDER BY s.inicio DESC LIMIT 1")
    Optional<Sesion> queSolapa(Long usuario, Instant inicio, Instant fin);
}
