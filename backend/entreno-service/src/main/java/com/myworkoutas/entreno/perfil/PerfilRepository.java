package com.myworkoutas.entreno.perfil;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface PerfilRepository extends JpaRepository<Perfil, Long> {

    List<Perfil> findByHogarIdOrderByNombreAsc(UUID hogarId);

    long countByHogarId(UUID hogarId);
}
