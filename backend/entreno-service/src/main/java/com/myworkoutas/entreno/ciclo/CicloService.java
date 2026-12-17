package com.myworkoutas.entreno.ciclo;

import com.myworkoutas.entreno.enums.Message.Msj;
import com.myworkoutas.entreno.exception.ValidationException;
import com.myworkoutas.entreno.perfil.Perfil;
import com.myworkoutas.entreno.perfil.PerfilService;
import com.myworkoutas.entreno.util.CodigoError;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class CicloService {

    /** Lista cerrada: nada de texto libre con datos de salud. */
    static final Set<String> SINTOMAS = Set.of("colicos", "cansancio", "dolor_cabeza", "hinchazon", "dolor_espalda",
            "sensibilidad", "animo_bajo", "nauseas", "sueno_malo");
    static final int DIAS_A_LA_VISTA = 400;

    private final DiaDeCicloRepository dias;
    private final PerfilService perfiles;
    private final Clock reloj;

    public CicloService(DiaDeCicloRepository dias, PerfilService perfiles, Clock reloj) {
        this.dias = dias;
        this.perfiles = perfiles;
        this.reloj = reloj;
    }

    /** Uno por dia: guardar el mismo dia lo reemplaza. */
    @Transactional
    public DiaDeCicloDTO guardar(Long usuario, DiaDeCicloDTO d) {
        Perfil p = perfiles.exigir(usuario);
        LocalDate hoy = LocalDate.ofInstant(reloj.instant(), p.zona());
        if (d.fecha().isAfter(hoy) || d.fecha().isBefore(hoy.minusDays(DIAS_A_LA_VISTA))) {
            throw new ValidationException(Msj.fechaInvalida, CodigoError.DATO_INVALIDO);
        }
        if (!SINTOMAS.containsAll(d.sintomas())) {
            throw new ValidationException(Msj.sintomaInvalido, CodigoError.DATO_INVALIDO);
        }
        DiaDeCiclo x = dias.findByUsuarioIdAndFecha(usuario, d.fecha()).orElseGet(() -> {
            DiaDeCiclo n = new DiaDeCiclo();
            n.setId(UUID.randomUUID());
            n.setUsuarioId(usuario);
            n.setFecha(d.fecha());
            n.setCreation(reloj.instant());
            return n;
        });
        x.setRegla(d.regla());
        x.setSintomas(d.sintomas().stream().distinct().sorted().toList());
        x.setEnergia(d.energia());
        return DiaDeCicloDTO.de(dias.saveAndFlush(x));
    }

    @Transactional(readOnly = true)
    public List<DiaDeCicloDTO> todos(Long usuario) {
        Perfil p = perfiles.exigir(usuario);
        LocalDate desde = LocalDate.ofInstant(reloj.instant(), p.zona()).minusDays(DIAS_A_LA_VISTA);
        return dias.findByUsuarioIdAndFechaGreaterThanEqualOrderByFechaAsc(usuario, desde).stream()
                .map(DiaDeCicloDTO::de).toList();
    }

    @Transactional
    public boolean borrar(Long usuario, LocalDate fecha) {
        DiaDeCiclo x = dias.findByUsuarioIdAndFecha(usuario, fecha)
                .orElseThrow(() -> new ValidationException(Msj.cicloNoEncontrado, CodigoError.NO_ENCONTRADO));
        dias.delete(x);
        return true;
    }
}
