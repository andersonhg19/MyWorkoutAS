package com.myworkoutas.entreno.ayuno;

import com.myworkoutas.entreno.enums.Message.Msj;
import com.myworkoutas.entreno.exception.ValidationException;
import com.myworkoutas.entreno.util.CodigoError;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

/**
 * Reglas (apps de referencia y evidencia, ver documentación/modulos.md):
 * - Un solo ayuno abierto por persona y sin solaparse con el anterior.
 * - El inicio puede ir hasta 48 h atras (se le olvido darle) pero nunca en el futuro.
 * - Menos de 1 h al terminar = toque por error: se descarta y no cuenta.
 * - A las 72 h se cierra solo: la app no acompaña ayunos mas largos sin un medico.
 */
@Service
public class AyunoService {

    static final Duration MINIMO = Duration.ofHours(1);
    static final Duration MAXIMO = Duration.ofHours(72);
    static final Duration ATRAS = Duration.ofHours(48);

    /** Las comidas que se devuelven y hasta cuando atras se pueden anotar. */
    static final Duration COMIDAS_VISIBLES = Duration.ofDays(14);
    static final Duration COMIDA_ATRAS = Duration.ofDays(7);
    /** Un ayuno olvidado o corregido puede ser de hasta 2 semanas atras. */
    static final Duration EDITAR_ATRAS = Duration.ofDays(14);

    private final AyunoRepository ayunos;
    private final ComidaRepository comidas;
    private final HorarioAyunoRepository horarios;
    private final Clock reloj;

    public AyunoService(AyunoRepository ayunos, ComidaRepository comidas, HorarioAyunoRepository horarios,
            Clock reloj) {
        this.ayunos = ayunos;
        this.comidas = comidas;
        this.horarios = horarios;
        this.reloj = reloj;
    }

    @Transactional
    public MisAyunosDTO mios(Long usuario) {
        cerrarSiPasoElMaximo(usuario);
        AyunoDTO activo = ayunos.findByUsuarioIdAndFinIsNull(usuario).map(AyunoDTO::de).orElse(null);
        return new MisAyunosDTO(activo,
                ayunos.findTop90ByUsuarioIdAndFinNotNullOrderByInicioDesc(usuario).stream().map(AyunoDTO::de).toList(),
                comidas.findTop200ByUsuarioIdAndMomentoAfterOrderByMomentoDesc(usuario,
                        reloj.instant().minus(COMIDAS_VISIBLES)).stream().map(ComidaDTO::de).toList(),
                horarios.findById(usuario).map(HorarioAyunoDTO::de).orElse(null));
    }

    /** Anota una comida. Nunca toca el ayuno: si la persona quiere terminarlo, la app lo pide aparte. */
    @Transactional
    public ComidaDTO anotarComida(Long usuario, NuevaComidaDTO d) {
        Instant ahora = reloj.instant();
        Instant momento = d.momento() == null ? ahora : d.momento();
        if (momento.isAfter(ahora) || momento.isBefore(ahora.minus(COMIDA_ATRAS))) {
            throw new ValidationException(Msj.horaInvalida, CodigoError.DATO_INVALIDO);
        }
        Comida c = new Comida();
        c.setId(UUID.randomUUID());
        c.setUsuarioId(usuario);
        c.setMomento(momento);
        c.setTipo(d.tipo());
        c.setNota(d.nota() == null || d.nota().isBlank() ? null : d.nota().strip());
        c.setCreation(ahora);
        return ComidaDTO.de(comidas.saveAndFlush(c));
    }

    @Transactional
    public boolean borrarComida(Long usuario, UUID id) {
        comidas.delete(comidas.findByIdAndUsuarioId(id, usuario)
                .orElseThrow(() -> new ValidationException(Msj.comidaNoEncontrada, CodigoError.NO_ENCONTRADO)));
        return true;
    }

    @Transactional
    public HorarioAyunoDTO guardarHorario(Long usuario, HorarioAyunoDTO d) {
        HorarioAyuno h = horarios.findById(usuario).orElseGet(HorarioAyuno::new);
        h.setUsuarioId(usuario);
        h.setProtocolo(d.protocolo());
        h.setMetaHoras(d.metaHoras().setScale(1, RoundingMode.HALF_UP));
        h.setInicioLocal(d.inicioLocal());
        h.setActualizado(reloj.instant());
        return HorarioAyunoDTO.de(horarios.saveAndFlush(h));
    }

    @Transactional
    public boolean quitarHorario(Long usuario) {
        horarios.findById(usuario).ifPresent(horarios::delete);
        return true;
    }

    /** Corrige inicio y fin de un ayuno ya terminado. */
    @Transactional
    public AyunoDTO editar(Long usuario, UUID id, EditarAyunoDTO d) {
        Ayuno a = ayunos.findByIdAndUsuarioId(id, usuario)
                .filter(x -> x.getFin() != null)
                .orElseThrow(() -> new ValidationException(Msj.sinAyuno, CodigoError.NO_ENCONTRADO));
        exigirTramo(usuario, id, d.inicio(), d.fin());
        a.setInicio(d.inicio());
        a.setFin(d.fin());
        return AyunoDTO.de(ayunos.saveAndFlush(a));
    }

    /** Un ayuno que se hizo sin la app: se anota ya terminado. */
    @Transactional
    public AyunoDTO olvidado(Long usuario, OlvidadoDTO d) {
        UUID id = UUID.randomUUID();
        exigirTramo(usuario, id, d.inicio(), d.fin());
        Ayuno a = new Ayuno();
        a.setId(id);
        a.setUsuarioId(usuario);
        a.setProtocolo(d.protocolo());
        a.setMetaHoras(d.metaHoras().setScale(1, RoundingMode.HALF_UP));
        a.setInicio(d.inicio());
        a.setFin(d.fin());
        a.setCreation(reloj.instant());
        return AyunoDTO.de(ayunos.saveAndFlush(a));
    }

    @Transactional
    public AyunoDTO empezar(Long usuario, EmpezarAyunoDTO d) {
        cerrarSiPasoElMaximo(usuario);
        if (ayunos.findByUsuarioIdAndFinIsNull(usuario).isPresent()) {
            throw new ValidationException(Msj.ayunoAbierto, CodigoError.DUPLICADO);
        }
        Instant inicio = d.inicio() == null ? reloj.instant() : d.inicio();
        exigirInicio(usuario, inicio);
        Ayuno a = new Ayuno();
        a.setId(UUID.randomUUID());
        a.setUsuarioId(usuario);
        a.setProtocolo(d.protocolo());
        a.setMetaHoras(d.metaHoras().setScale(1, RoundingMode.HALF_UP));
        a.setInicio(inicio);
        a.setCreation(reloj.instant());
        return AyunoDTO.de(ayunos.saveAndFlush(a));
    }

    /** Devuelve el ayuno terminado, o null si duro menos de 1 h y se descarto. */
    @Transactional
    public AyunoDTO terminar(Long usuario, HoraDTO d) {
        Ayuno a = abierto(usuario);
        Instant ahora = reloj.instant();
        Instant fin = d == null || d.hora() == null ? ahora : d.hora();
        if (!fin.isAfter(a.getInicio()) || fin.isAfter(ahora)) {
            throw new ValidationException(Msj.horaInvalida, CodigoError.DATO_INVALIDO);
        }
        if (Duration.between(a.getInicio(), fin).compareTo(MINIMO) < 0) {
            ayunos.delete(a);
            return null;
        }
        a.setFin(min(fin, a.getInicio().plus(MAXIMO)));
        return AyunoDTO.de(ayunos.saveAndFlush(a));
    }

    @Transactional
    public boolean descartar(Long usuario) {
        ayunos.delete(abierto(usuario));
        return true;
    }

    @Transactional
    public AyunoDTO cambiarInicio(Long usuario, HoraDTO d) {
        Ayuno a = abierto(usuario);
        if (d == null || d.hora() == null) {
            throw new ValidationException(Msj.horaInvalida, CodigoError.DATO_INVALIDO);
        }
        exigirInicio(usuario, d.hora());
        a.setInicio(d.hora());
        return AyunoDTO.de(ayunos.saveAndFlush(a));
    }

    @Transactional
    public boolean borrar(Long usuario, UUID id) {
        Ayuno a = ayunos.findByIdAndUsuarioId(id, usuario)
                .orElseThrow(() -> new ValidationException(Msj.sinAyuno, CodigoError.NO_ENCONTRADO));
        ayunos.delete(a);
        return true;
    }

    private Ayuno abierto(Long usuario) {
        return ayunos.findByUsuarioIdAndFinIsNull(usuario)
                .orElseThrow(() -> new ValidationException(Msj.sinAyuno, CodigoError.NO_ENCONTRADO));
    }

    private void exigirInicio(Long usuario, Instant inicio) {
        Instant ahora = reloj.instant();
        boolean futuro = inicio.isAfter(ahora);
        boolean viejo = inicio.isBefore(ahora.minus(ATRAS));
        boolean solapa = ayunos.findFirstByUsuarioIdAndFinNotNullOrderByFinDesc(usuario)
                .map(u -> inicio.isBefore(u.getFin())).orElse(false);
        if (futuro || viejo || solapa) {
            throw new ValidationException(Msj.horaInvalida, CodigoError.DATO_INVALIDO);
        }
    }

    private void exigirTramo(Long usuario, UUID id, Instant inicio, Instant fin) {
        Instant ahora = reloj.instant();
        Duration dura = Duration.between(inicio, fin);
        boolean mal = fin.isAfter(ahora) || inicio.isBefore(ahora.minus(EDITAR_ATRAS))
                || dura.compareTo(MINIMO) < 0 || dura.compareTo(MAXIMO) > 0
                || ayunos.cruces(usuario, id, inicio, fin) > 0;
        if (mal) {
            throw new ValidationException(Msj.ayunoSeCruza, CodigoError.DATO_INVALIDO);
        }
    }

    private void cerrarSiPasoElMaximo(Long usuario) {
        ayunos.findByUsuarioIdAndFinIsNull(usuario).ifPresent(a -> {
            Instant tope = a.getInicio().plus(MAXIMO);
            if (reloj.instant().isAfter(tope)) {
                a.setFin(tope);
                ayunos.saveAndFlush(a);
            }
        });
    }

    private static Instant min(Instant a, Instant b) {
        return a.isBefore(b) ? a : b;
    }

    static BigDecimal horas(Duration d) {
        return BigDecimal.valueOf(d.toMinutes()).divide(BigDecimal.valueOf(60), 1, RoundingMode.HALF_UP);
    }
}
