package com.myworkoutas.entreno.aviso;

import com.myworkoutas.entreno.perfil.Perfil;
import com.myworkoutas.entreno.perfil.PerfilRepository;
import com.myworkoutas.entreno.semana.MiSemanaDTO;
import com.myworkoutas.entreno.semana.SemanaService;
import com.myworkoutas.entreno.sesion.SesionRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Clock;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.stream.Collectors;

/** Un recordatorio que la persona eligio. No presiona: calla si ya cumplio, si pauso o si nadie le hace caso. */
@Slf4j
@Service
public class RecordatorioService {

    static final int AVISOS_SIN_RESPUESTA = 4;
    private static final Duration RESPUESTA = Duration.ofHours(3);
    /** Si el servidor estuvo apagado a la hora elegida, un aviso tardio ya no ayuda. */
    private static final long MINUTOS_DE_GRACIA = 15;

    private final RecordatorioRepository recordatorios;
    private final CanalRepository canales;
    private final PerfilRepository perfiles;
    private final SesionRepository sesiones;
    private final SemanaService semanas;
    private final Cartero cartero;
    private final Clock reloj;
    private final TransactionTemplate transaccion;

    public RecordatorioService(RecordatorioRepository recordatorios, CanalRepository canales,
                               PerfilRepository perfiles, SesionRepository sesiones, SemanaService semanas,
                               Cartero cartero, Clock reloj, TransactionTemplate transaccion) {
        this.recordatorios = recordatorios;
        this.canales = canales;
        this.perfiles = perfiles;
        this.sesiones = sesiones;
        this.semanas = semanas;
        this.cartero = cartero;
        this.reloj = reloj;
        this.transaccion = transaccion;
    }

    @Transactional(readOnly = true)
    public RecordatorioDTO mio(Long usuario) {
        return recordatorios.findById(usuario).map(RecordatorioService::dto).orElse(null);
    }

    @Transactional
    public RecordatorioDTO guardar(Long usuario, RecordatorioDTO d) {
        String dias = d.dias().stream().distinct().sorted().map(String::valueOf).collect(Collectors.joining(","));
        LocalDate ultimo = recordatorios.findById(usuario).map(Recordatorio::getUltimoEnvio).orElse(null);
        return dto(recordatorios.save(new Recordatorio(usuario, d.activo(), dias, d.hora(), d.que().trim(),
                d.planB().trim(), 0, ultimo)));
    }

    @Scheduled(fixedDelay = 60_000, initialDelay = 30_000)
    public void repasar() {
        for (Recordatorio r : recordatorios.findByActivoTrue()) {
            /* Una transaccion por persona: el fallo de una no deshace ni repite los avisos de las demas. */
            try {
                transaccion.executeWithoutResult(t -> revisar(r.getUsuarioId()));
            } catch (RuntimeException e) {
                log.warn("Recordatorio de {} sin atender", r.getUsuarioId(), e);
            }
        }
    }

    private void revisar(Long usuario) {
        Recordatorio r = recordatorios.findById(usuario).orElse(null);
        Perfil p = perfiles.findById(usuario).orElse(null);
        Canal c = canales.findById(usuario).orElse(null);
        if (r != null && p != null && c != null && toca(r, LocalDateTime.ofInstant(reloj.instant(), p.zona()))) {
            atender(r, p, c);
        }
    }

    private void atender(Recordatorio r, Perfil p, Canal c) {
        LocalDateTime ahora = LocalDateTime.ofInstant(reloj.instant(), p.zona());
        MiSemanaDTO s = semanas.mia(p.getUsuarioId());
        boolean yaHoy = s.minutosPorDia().get(ahora.getDayOfWeek().getValue() - 1) > 0;
        if (yaHoy || s.semana().cumplida() || s.pausa() != null) return;
        int ignorados = ignorados(r, p);
        if (ignorados >= AVISOS_SIN_RESPUESTA) {
            r.setSinRespuesta(ignorados);
            r.setActivo(false);
            return;
        }
        /* La cuenta se guarda solo si el aviso salio: asi cada aviso se evalua una vez. */
        if (cartero.enviar(c.getTema(), r.getQue(), "Si hoy no va, también cuenta descansar. Plan B: " + r.getPlanB(), 3)) {
            r.setSinRespuesta(ignorados);
            r.setUltimoEnvio(ahora.toLocalDate());
        }
    }

    /** Antes de mandar el siguiente se mira si el anterior sirvio: ¿hubo entreno en las 3 horas siguientes? */
    private int ignorados(Recordatorio r, Perfil p) {
        if (r.getUltimoEnvio() == null) return r.getSinRespuesta();
        var envio = r.getUltimoEnvio().atTime(r.getHora()).atZone(p.zona()).toInstant();
        boolean sirvio = sesiones.huboEntre(p.getUsuarioId(), envio, envio.plus(RESPUESTA));
        return sirvio ? 0 : r.getSinRespuesta() + 1;
    }

    static boolean toca(Recordatorio r, LocalDateTime ahora) {
        long pasaron = Duration.between(ahora.toLocalDate().atTime(r.getHora()), ahora).toMinutes();
        return Arrays.asList(r.getDias().split(",")).contains(String.valueOf(ahora.getDayOfWeek().getValue()))
                && pasaron >= 0 && pasaron < MINUTOS_DE_GRACIA
                && !ahora.toLocalDate().equals(r.getUltimoEnvio());
    }

    private static RecordatorioDTO dto(Recordatorio r) {
        return new RecordatorioDTO(r.getActivo(),
                Arrays.stream(r.getDias().split(",")).map(Integer::valueOf).toList(), r.getHora(), r.getQue(),
                r.getPlanB(), !r.getActivo() && r.getSinRespuesta() >= AVISOS_SIN_RESPUESTA);
    }
}
