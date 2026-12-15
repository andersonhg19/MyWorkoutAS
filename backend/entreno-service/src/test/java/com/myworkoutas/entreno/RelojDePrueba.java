package com.myworkoutas.entreno;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

/** Un reloj que las pruebas mueven a mano: las reglas semanales no se prueban esperando al lunes. */
public class RelojDePrueba extends Clock {

    /** Lunes 2026-03-02, 08:00 en Bogota. */
    public static final Instant INICIO = Instant.parse("2026-03-02T13:00:00Z");

    private Instant ahora = INICIO;

    @TestConfiguration
    static class Config {
        @Bean
        @Primary
        RelojDePrueba relojDePrueba() {
            return new RelojDePrueba();
        }
    }

    public void reiniciar() {
        ahora = INICIO;
    }

    public void ir(String instante) {
        ahora = Instant.parse(instante);
    }

    @Override
    public Instant instant() {
        return ahora;
    }

    @Override
    public ZoneId getZone() {
        return ZoneOffset.UTC;
    }

    @Override
    public Clock withZone(ZoneId zona) {
        return this;
    }
}
