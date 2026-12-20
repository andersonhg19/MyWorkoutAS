package com.myworkoutas.entreno.sesion;

import com.myworkoutas.entreno.dto.PageDTO;
import com.myworkoutas.entreno.dto.PaginaDTO;
import com.myworkoutas.entreno.enums.Message.Msj;
import com.myworkoutas.entreno.exception.ValidationException;
import com.myworkoutas.entreno.perfil.PerfilService;
import com.myworkoutas.entreno.util.CodigoError;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
public class SesionService {

    static final Duration RELOJ_ADELANTADO = Duration.ofMinutes(10);
    static final Duration MAS_VIEJO = Duration.ofDays(30);
    static final int MINUTO = 60;

    private final SesionRepository sesiones;
    private final PerfilService perfiles;
    private final Clock reloj;

    public SesionService(SesionRepository sesiones, PerfilService perfiles, Clock reloj) {
        this.sesiones = sesiones;
        this.perfiles = perfiles;
        this.reloj = reloj;
    }

    /**
     * El id lo pone el dispositivo, asi que una cola que reintenta no duplica. Un id que ya es de OTRA persona se
     * rechaza como "no encontrado": no se confirma que exista.
     */
    @Transactional
    public SesionDTO guardar(Long usuario, SesionSaveDTO d) {
        Sesion previa = sesiones.findById(d.id()).orElse(null);
        if (previa != null) {
            if (!previa.getUsuarioId().equals(usuario)) throw noExiste();
            if (!crece(previa, d)) return SesionDTO.de(previa, null);
        }
        Instant ahora = reloj.instant();
        if (d.fin().isBefore(d.inicio())) throw new ValidationException(Msj.cuerpoInvalido, CodigoError.DATO_INVALIDO);
        if (d.fin().isAfter(ahora.plus(RELOJ_ADELANTADO))) {
            throw new ValidationException(Msj.entrenoEnElFuturo, CodigoError.EN_EL_FUTURO);
        }
        if (d.inicio().isBefore(ahora.minus(MAS_VIEJO))) {
            throw new ValidationException(Msj.entrenoMuyViejo, CodigoError.DATO_INVALIDO);
        }
        /* No se puede haber andado mas rato del que paso. */
        long pasaron = Duration.between(d.inicio(), d.fin()).getSeconds() + MINUTO;
        if (previa != null) return SesionDTO.de(completar(previa, d, pasaron, ahora), null);
        Sesion s = sesiones.save(Sesion.builder()
                .id(d.id()).usuarioId(usuario).inicio(d.inicio()).fin(d.fin())
                .diaLocal(LocalDate.ofInstant(d.inicio(), perfiles.exigir(usuario).zona()))
                .segundos((int) Math.min(d.segundos(), pasaron))
                .distanciaM(d.distanciaM()).desnivelM(d.desnivelM()).kcal(d.kcal())
                .pulsoMedio(d.pulsoMedio()).pulsoMax(d.pulsoMax())
                .nombre(d.nombre().trim()).planRef(d.planRef()).manual(d.manual())
                .sensacion(d.sensacion()).muestras(d.muestras())
                .pasos(d.pasos())
                .segundosActivos(activos(d, pasaron))
                .active(true).creation(ahora).lastUpdate(ahora).build());
        return SesionDTO.de(s, null);
    }

    /**
     * Un entreno medido que se subio a medias (la pestana se congelo) y luego termino: misma id, mismo inicio y un fin
     * posterior. Solo crece: reenviar el viejo no borra nada, y uno borrado no revive.
     */
    private static boolean crece(Sesion previa, SesionSaveDTO d) {
        return Boolean.TRUE.equals(previa.getActive()) && !Boolean.TRUE.equals(previa.getManual())
                && previa.getInicio().equals(d.inicio()) && d.fin().isAfter(previa.getFin())
                && d.segundos() >= previa.getSegundos();
    }

    private static Sesion completar(Sesion s, SesionSaveDTO d, long pasaron, Instant ahora) {
        s.setFin(d.fin());
        s.setSegundos((int) Math.min(d.segundos(), pasaron));
        s.setDistanciaM(d.distanciaM());
        s.setDesnivelM(d.desnivelM());
        s.setKcal(d.kcal());
        s.setPasos(d.pasos());
        s.setMuestras(d.muestras());
        s.setSegundosActivos(activos(d, pasaron));
        /* El pulso pudo llegar aparte, del reloj: no se pierde porque la web no lo tenga. */
        if (d.pulsoMedio() != null) s.setPulsoMedio(d.pulsoMedio());
        if (d.pulsoMax() != null) s.setPulsoMax(d.pulsoMax());
        s.setLastUpdate(ahora);
        return s;
    }

    private static Integer activos(SesionSaveDTO d, long pasaron) {
        return d.segundosActivos() == null ? null
                : (int) Math.min(d.segundosActivos(), Math.min(d.segundos(), pasaron));
    }

    @Transactional(readOnly = true)
    public PageDTO<SesionDTO> historial(Long usuario, PaginaDTO d) {
        return PageDTO.de(sesiones.historial(usuario, PageRequest.of(d.page(), d.size())));
    }

    @Transactional(readOnly = true)
    public SesionDTO ver(Long usuario, UUID id) {
        Sesion s = exigir(usuario, id);
        return SesionDTO.de(s, s.getMuestras());
    }

    @Transactional
    public SesionDTO sensacion(Long usuario, UUID id, String sensacion) {
        Sesion s = exigir(usuario, id);
        s.setSensacion(sensacion);
        s.setLastUpdate(reloj.instant());
        return SesionDTO.de(s, null);
    }

    @Transactional
    public boolean borrar(Long usuario, UUID id) {
        Sesion s = exigir(usuario, id);
        s.setActive(false);
        s.setLastUpdate(reloj.instant());
        return true;
    }

    /** Pega el pulso que trajo el reloj al entreno de ese rato. @return si habia un entreno al que pegarselo. */
    @Transactional
    public boolean ponerPulso(Long usuario, List<Latido> latidos) {
        if (latidos.isEmpty()) return false;
        List<Latido> orden = latidos.stream().sorted(java.util.Comparator.comparing(Latido::cuando)).toList();
        Sesion s = sesiones.queSolapa(usuario, orden.get(0).cuando(),
                orden.get(orden.size() - 1).cuando().plusSeconds(1)).orElse(null);
        if (s == null) return false;
        List<Latido> dentro = orden.stream()
                .filter(l -> !l.cuando().isBefore(s.getInicio()) && !l.cuando().isAfter(s.getFin())).toList();
        if (dentro.isEmpty()) return false;
        s.setPulsoMedio((int) Math.round(dentro.stream().mapToInt(Latido::pulso).average().orElseThrow()));
        s.setPulsoMax(dentro.stream().mapToInt(Latido::pulso).max().orElseThrow());
        s.setLastUpdate(reloj.instant());
        return true;
    }

    private Sesion exigir(Long usuario, UUID id) {
        return sesiones.findByIdAndUsuarioIdAndActiveTrue(id, usuario).orElseThrow(SesionService::noExiste);
    }

    private static ValidationException noExiste() {
        return new ValidationException(Msj.entrenoNoEncontrado, CodigoError.NO_ENCONTRADO);
    }
}
