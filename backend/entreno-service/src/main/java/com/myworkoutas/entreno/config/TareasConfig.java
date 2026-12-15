package com.myworkoutas.entreno.config;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

/** Las tareas programadas (recordatorios). En las pruebas se apagan. */
@Configuration
@EnableScheduling
@ConditionalOnProperty(name = "mwas.tareas.habilitadas", havingValue = "true", matchIfMissing = true)
public class TareasConfig {
}
