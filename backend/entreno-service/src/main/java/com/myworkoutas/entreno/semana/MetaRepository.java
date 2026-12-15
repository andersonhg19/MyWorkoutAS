package com.myworkoutas.entreno.semana;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDate;
import java.util.List;

public interface MetaRepository extends JpaRepository<MetaSemanal, MetaSemanal.Clave> {

    List<MetaSemanal> findByUsuarioIdOrderByVigenteDesdeAsc(Long usuarioId);

    /** Dos miradas a la vez calculan la misma meta: gana la primera y la otra no falla. */
    @Modifying
    @Query(value = """
            INSERT INTO mwas_meta (usuario_id, vigente_desde, dias, minutos)
            VALUES (:usuario, :lunes, :dias, :minutos) ON CONFLICT DO NOTHING""", nativeQuery = true)
    void fijar(Long usuario, LocalDate lunes, int dias, int minutos);
}
