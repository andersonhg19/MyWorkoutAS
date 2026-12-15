package com.myworkoutas.entreno.semana;

import com.myworkoutas.entreno.enums.Message.Msj;
import com.myworkoutas.entreno.exception.ValidationException;
import com.myworkoutas.entreno.perfil.PerfilService;
import com.myworkoutas.entreno.util.CodigoError;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

@Service
public class PausaService {

    private final PausaRepository pausas;
    private final PerfilService perfiles;
    private final Clock reloj;

    public PausaService(PausaRepository pausas, PerfilService perfiles, Clock reloj) {
        this.pausas = pausas;
        this.perfiles = perfiles;
        this.reloj = reloj;
    }

    /** Solo hay una pausa a la vez: la nueva reemplaza a la que siga abierta. */
    @Transactional
    public PausaDTO guardar(Long usuario, PausaDTO d) {
        LocalDate hoy = hoy(usuario);
        long dias = ChronoUnit.DAYS.between(d.desde(), d.hasta()) + 1;
        if (dias < 1 || dias > 90 || d.desde().isBefore(hoy.minusDays(7)) || d.desde().isAfter(hoy.plusDays(30))) {
            throw new ValidationException(Msj.pausaInvalida, CodigoError.DATO_INVALIDO);
        }
        pausas.findByUsuarioIdOrderByDesdeAsc(usuario).stream()
                .filter(p -> !p.getHasta().isBefore(hoy)).forEach(pausas::delete);
        pausas.save(new PausaDeRacha(UUID.randomUUID(), usuario, d.desde(), d.hasta(), d.motivo(), reloj.instant()));
        return d;
    }

    /** Termina ayer: hoy ya cuenta como dia normal. Una pausa que no llego a empezar se borra. */
    @Transactional
    public boolean terminar(Long usuario) {
        LocalDate hoy = hoy(usuario);
        PausaDeRacha p = pausas.findByUsuarioIdOrderByDesdeAsc(usuario).stream()
                .filter(x -> !x.getHasta().isBefore(hoy)).findFirst()
                .orElseThrow(() -> new ValidationException(Msj.sinPausa, CodigoError.NO_ENCONTRADO));
        if (p.getDesde().isBefore(hoy)) p.setHasta(hoy.minusDays(1));
        else pausas.delete(p);
        return true;
    }

    private LocalDate hoy(Long usuario) {
        return LocalDate.ofInstant(reloj.instant(), perfiles.exigir(usuario).zona());
    }
}
