package com.myworkoutas.entreno.semana;

import com.myworkoutas.entreno.motivacion.Anillos.Metas;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.TreeMap;

/** Las metas de cada dia y desde cuando rigen. */
@Repository
public class MetaDiaRepository {

    private final JdbcTemplate jdbc;

    public MetaDiaRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    TreeMap<LocalDate, Metas> todas(Long usuario) {
        TreeMap<LocalDate, Metas> m = new TreeMap<>();
        jdbc.query("SELECT desde, minutos, kcal, pasos, km FROM mwas_meta_dia WHERE usuario_id = ?",
                f -> {
                    m.put(f.getObject("desde", LocalDate.class), new Metas(f.getObject("minutos", Integer.class),
                            f.getObject("kcal", Integer.class), f.getObject("pasos", Integer.class),
                            f.getBigDecimal("km")));
                }, usuario);
        return m;
    }

    void regir(Long usuario, LocalDate desde, Metas m) {
        jdbc.update("INSERT INTO mwas_meta_dia (usuario_id, desde, minutos, kcal, pasos, km) VALUES (?, ?, ?, ?, ?, ?) "
                + "ON CONFLICT (usuario_id, desde) DO UPDATE SET minutos = EXCLUDED.minutos, kcal = EXCLUDED.kcal, "
                + "pasos = EXCLUDED.pasos, km = EXCLUDED.km", usuario, desde, m.minutos(), m.kcal(), m.pasos(), m.km());
    }
}
