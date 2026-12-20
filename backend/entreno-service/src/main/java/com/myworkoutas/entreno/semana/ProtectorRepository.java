package com.myworkoutas.entreno.semana;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

/** Medallas ganadas (cada una da un protector) y los dias que la persona protegio a mano. */
@Repository
public class ProtectorRepository {

    private final JdbcTemplate jdbc;

    public ProtectorRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** @return si era nueva: repetir una medalla no da otro protector. */
    boolean ganar(Long usuario, String medalla, LocalDate dia) {
        return jdbc.update("INSERT INTO mwas_medalla (usuario_id, medalla, ganada) VALUES (?, ?, ?) "
                + "ON CONFLICT DO NOTHING", usuario, medalla, dia) > 0;
    }

    List<LocalDate> ganados(Long usuario) {
        return jdbc.queryForList("SELECT ganada FROM mwas_medalla WHERE usuario_id = ? ORDER BY ganada",
                LocalDate.class, usuario);
    }

    List<LocalDate> usados(Long usuario) {
        return jdbc.queryForList("SELECT dia FROM mwas_protector WHERE usuario_id = ? ORDER BY dia",
                LocalDate.class, usuario);
    }

    void usar(Long usuario, LocalDate dia) {
        jdbc.update("INSERT INTO mwas_protector (usuario_id, dia) VALUES (?, ?) ON CONFLICT DO NOTHING", usuario, dia);
    }

    void quitar(Long usuario, LocalDate dia) {
        jdbc.update("DELETE FROM mwas_protector WHERE usuario_id = ? AND dia = ?", usuario, dia);
    }
}
