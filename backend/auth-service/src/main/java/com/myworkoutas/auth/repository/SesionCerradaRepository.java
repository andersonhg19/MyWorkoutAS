package com.myworkoutas.auth.repository;

import com.myworkoutas.auth.entity.SesionCerrada;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;

public interface SesionCerradaRepository extends JpaRepository<SesionCerrada, String> {

    @Modifying
    @Query("DELETE FROM SesionCerrada s WHERE s.cerrada < :antes")
    int olvidarAnterioresA(@Param("antes") LocalDateTime antes);
}
