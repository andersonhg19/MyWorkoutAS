package com.myworkoutas.entreno.semana;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface PausaRepository extends JpaRepository<PausaDeRacha, UUID> {

    List<PausaDeRacha> findByUsuarioIdOrderByDesdeAsc(Long usuarioId);
}
