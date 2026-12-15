package com.myworkoutas.entreno.aviso;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface CanalRepository extends JpaRepository<Canal, Long> {

    Optional<Canal> findByTokenHash(String tokenHash);
}
