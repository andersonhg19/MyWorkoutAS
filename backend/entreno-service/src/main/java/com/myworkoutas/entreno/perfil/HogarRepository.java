package com.myworkoutas.entreno.perfil;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface HogarRepository extends JpaRepository<Hogar, UUID> {

    Optional<Hogar> findByCodigo(String codigo);
}
