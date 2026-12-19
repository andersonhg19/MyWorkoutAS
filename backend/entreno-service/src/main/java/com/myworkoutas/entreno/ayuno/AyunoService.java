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
import java.util.HashSet;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

/**
 * Reglas (apps de referencia y evidencia, ver documentación/modulos.md):
 * - Un solo ayuno abierto por persona y sin solaparse con el anterior.
 * - El inicio puede ir hasta 48 h atras (se le olvido darle) pero nunca en el futuro.
 * - Menos de 1 h al terminar = toque por error: se descarta y no cuenta.
 * - A las 72 h se cierra solo: la app no acompaña ayunos mas largos sin un medico.
 * - "Voy a comer" corta el ayuno en marcha; "Terminé de comer" empieza uno automatico. Una comida sin "Terminé"
 *   se cierra sola a las 2 h con fin a la hora. Un ayuno automatico que dura menos de la mitad de su meta no se
 *   guarda: es una pausa dentro de la ventana. Escenarios completos en documentación/ayuno-comidas.md.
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

    /** Una comida sin "Terminé" se cierra sola pasado este tiempo, con fin estimado a DURACION_SUPUESTA. */
    static final Duration CIERRA_SOLA = Duration.ofHours(2);
    static final Duration DURACION_SUPUESTA = Duration.ofHours(1);
    static final Duration COMIDA_MAXIMA = Duration.ofHours(6);
    /** "Voy a comer" y "Terminé" se pueden marcar con hora de hasta 12 h atras. */
    static final Duration MARCAR_ATRAS = Duration.ofHours(12);
    /** Deshacer solo vale para lo que se marco hace poco. */
    static final Duration DESHACER = Duration.ofHours(2);
    private static final UUID NINGUNO = new UUID(0, 0);
    private static final String SIN_CALORIAS = "sin_calorias";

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
        sincronizar(usuario);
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
        String nota = d.nota() == null || d.nota().isBlank() ? null : d.nota().strip();
        if (!SIN_CALORIAS.equals(d.tipo())) {
            sincronizar(usuario);
            Comida c = registrarComida(usuario, momento, momento, true, d.tipo(), ahora);
            c.setNota(nota);
            return ComidaDTO.de(comidas.saveAndFlush(c));
        }
        Comida c = nueva(usuario, momento, d.tipo(), ahora);
        c.setFin(momento);
        c.setNota(nota);
        return ComidaDTO.de(comidas.saveAndFlush(c));
    }

    /** "Voy a comer": termina el ayuno en marcha (si hay) y abre la comida. */
    @Transactional
    public MisAyunosDTO voyAComer(Long usuario, ComerDTO d) {
        sincronizar(usuario);
        if (comidas.findByUsuarioIdAndFinIsNull(usuario).isPresent()) {
            throw new ValidationException(Msj.comidaAbierta, CodigoError.DUPLICADO);
        }
        Instant ahora = reloj.instant();
        Instant inicio = d == null || d.momento() == null ? ahora : d.momento();
        exigirMarca(inicio);
        Optional<Ayuno> activo = ayunos.findByUsuarioIdAndFinIsNull(usuario);
        if (activo.isPresent() && !inicio.isAfter(activo.get().getInicio())) {
            throw new ValidationException(Msj.comidaInvalida, CodigoError.DATO_INVALIDO);
        }
        if (comidas.cruces(usuario, NINGUNO, inicio, inicio.plusSeconds(1)) > 0) {
            throw new ValidationException(Msj.comidaInvalida, CodigoError.DATO_INVALIDO);
        }
        if (seCruzaConAyunos(usuario, inicio, inicio.plusSeconds(1), activo.map(Ayuno::getId).orElse(NINGUNO))) {
            throw new ValidationException(Msj.comidaEnAyuno, CodigoError.DATO_INVALIDO);
        }
        Comida c = nueva(usuario, inicio, tipoDe(d), ahora);
        activo.ifPresent(a -> cortar(a, inicio, c));
        comidas.saveAndFlush(c);
        return mios(usuario);
    }

    /** "Terminé de comer": cierra la comida abierta, o anota una entera si no se marco "Voy a comer". */
    @Transactional
    public MisAyunosDTO termine(Long usuario, ComerDTO d) {
        sincronizar(usuario);
        Instant ahora = reloj.instant();
        Instant fin = d == null || d.momento() == null ? ahora : d.momento();
        exigirMarca(fin);
        Optional<Comida> abierta = comidas.findByUsuarioIdAndFinIsNull(usuario);
        if (abierta.isPresent()) {
            Comida c = abierta.get();
            Duration dura = Duration.between(c.getMomento(), fin);
            if (dura.isNegative() || dura.compareTo(COMIDA_MAXIMA) > 0) {
                throw new ValidationException(Msj.comidaInvalida, CodigoError.DATO_INVALIDO);
            }
            c.setFin(fin);
            if (d != null && d.tipo() != null) {
                c.setTipo(d.tipo());
            }
            c.setActualizado(ahora);
            comidas.saveAndFlush(c);
            if (ayunos.findByUsuarioIdAndFinIsNull(usuario).isEmpty()) {
                empezarAutomatico(usuario, fin);
            }
            return mios(usuario);
        }
        boolean sinInicio = d == null || d.empezo() == null;
        Instant inicio = sinInicio ? fin : d.empezo();
        if (inicio.isBefore(ahora.minus(MARCAR_ATRAS))) {
            throw new ValidationException(Msj.comidaInvalida, CodigoError.DATO_INVALIDO);
        }
        comidas.saveAndFlush(registrarComida(usuario, inicio, fin, sinInicio, tipoDe(d), ahora));
        return mios(usuario);
    }

    /** Anota una comida que no se marco a tiempo (hasta 7 dias atras), con su inicio y su fin. */
    @Transactional
    public MisAyunosDTO comidaPasada(Long usuario, EditarComidaDTO d, String tipo) {
        sincronizar(usuario);
        comidas.saveAndFlush(registrarComida(usuario, d.inicio(), d.fin(), false,
                tipo == null ? "comida" : tipo, reloj.instant()));
        return mios(usuario);
    }

    /** Deshace el ultimo toque: "Voy a comer" (el ayuno vuelve como estaba) o "Terminé" (la comida se reabre). */
    @Transactional
    public MisAyunosDTO deshacer(Long usuario) {
        sincronizar(usuario);
        Instant ahora = reloj.instant();
        Comida c = comidas.findFirstByUsuarioIdAndTipoNotOrderByMomentoDesc(usuario, SIN_CALORIAS)
                .filter(x -> x.getActualizado().isAfter(ahora.minus(DESHACER)))
                .orElseThrow(() -> new ValidationException(Msj.nadaQueDeshacer, CodigoError.NO_ENCONTRADO));
        if (c.getFin() == null) {
            comidas.delete(c);
            comidas.flush();
            restaurar(usuario, c);
            return mios(usuario);
        }
        Ayuno siguiente = ayunos.findByUsuarioIdAndFinIsNull(usuario)
                .filter(a -> a.isAutomatico() && a.getInicio().equals(c.getFin()))
                .orElseThrow(() -> new ValidationException(Msj.nadaQueDeshacer, CodigoError.NO_ENCONTRADO));
        ayunos.delete(siguiente);
        ayunos.flush();
        if (c.isSinInicio()) {
            comidas.delete(c);
            comidas.flush();
            restaurar(usuario, c);
        } else {
            c.setFin(null);
            c.setFinAuto(false);
            c.setActualizado(ahora);
            comidas.saveAndFlush(c);
        }
        return mios(usuario);
    }

    /** Corrige inicio y fin de una comida cerrada. Si es la ultima, el ayuno que vino despues se mueve con ella. */
    @Transactional
    public MisAyunosDTO editarComida(Long usuario, UUID id, EditarComidaDTO d) {
        sincronizar(usuario);
        Comida c = comidas.findByIdAndUsuarioId(id, usuario).filter(x -> x.getFin() != null)
                .orElseThrow(() -> new ValidationException(Msj.comidaNoEncontrada, CodigoError.NO_ENCONTRADO));
        Instant ahora = reloj.instant();
        Instant inicio = d.inicio();
        Instant fin = SIN_CALORIAS.equals(c.getTipo()) ? inicio : d.fin();
        exigirComida(inicio, fin, ahora);
        if (comidas.cruces(usuario, c.getId(), inicio, finPunto(inicio, fin)) > 0) {
            throw new ValidationException(Msj.comidaInvalida, CodigoError.DATO_INVALIDO);
        }
        if (SIN_CALORIAS.equals(c.getTipo())) {
            c.setMomento(inicio);
            c.setFin(inicio);
            c.setActualizado(ahora);
            return guardarYLeer(usuario, c);
        }
        Optional<Ayuno> despues = ayunos.findByUsuarioIdAndFinIsNull(usuario)
                .filter(a -> a.isAutomatico() && a.getInicio().equals(c.getFin()));
        Optional<Ayuno> antes = Optional.ofNullable(c.getCortoAyunoId()).flatMap(ayunos::findById)
                .filter(a -> c.getMomento().equals(a.getFin()));
        Set<UUID> fuera = new HashSet<>();
        despues.ifPresent(a -> fuera.add(a.getId()));
        antes.ifPresent(a -> fuera.add(a.getId()));
        boolean choca = ayunos.queSeCruzan(usuario, inicio, finPunto(inicio, fin)).stream()
                .anyMatch(a -> !fuera.contains(a.getId()));
        if (choca) {
            throw new ValidationException(Msj.comidaEnAyuno, CodigoError.DATO_INVALIDO);
        }
        if (antes.isPresent()) {
            Duration dura = Duration.between(antes.get().getInicio(), inicio);
            if (dura.compareTo(MINIMO) < 0 || dura.compareTo(MAXIMO) > 0) {
                throw new ValidationException(Msj.comidaEnAyuno, CodigoError.DATO_INVALIDO);
            }
            antes.get().setFin(inicio);
            ayunos.saveAndFlush(antes.get());
        }
        despues.ifPresent(a -> {
            a.setInicio(fin);
            ayunos.saveAndFlush(a);
        });
        c.setMomento(inicio);
        c.setFin(fin);
        c.setFinAuto(false);
        c.setSinInicio(false);
        c.setActualizado(ahora);
        return guardarYLeer(usuario, c);
    }

    /** Borra una comida. Si estaba abierta equivale a "me equivoqué": el ayuno que corto vuelve. Si ya estaba
     *  cerrada, el ayuno que vino despues sigue: si no se comio, ese ayuno es real. */
    @Transactional
    public boolean borrarComida(Long usuario, UUID id) {
        Comida c = comidas.findByIdAndUsuarioId(id, usuario)
                .orElseThrow(() -> new ValidationException(Msj.comidaNoEncontrada, CodigoError.NO_ENCONTRADO));
        comidas.delete(c);
        comidas.flush();
        if (c.getFin() == null) {
            restaurar(usuario, c);
        }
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
        /* Si en ese rato hay comidas anotadas, no fue un ayuno. */
        if (comidas.cruces(usuario, NINGUNO, d.inicio(), d.fin()) > 0) {
            throw new ValidationException(Msj.ayunoSeCruza, CodigoError.DATO_INVALIDO);
        }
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
        sincronizar(usuario);
        if (comidas.findByUsuarioIdAndFinIsNull(usuario).isPresent()) {
            throw new ValidationException(Msj.comidaAbierta, CodigoError.DUPLICADO);
        }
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

    /** Cierra la comida que se quedo abierta mas de 2 h y arranca el ayuno que le sigue; luego el tope de 72 h. */
    private void sincronizar(Long usuario) {
        comidas.findByUsuarioIdAndFinIsNull(usuario).ifPresent(c -> {
            Instant ahora = reloj.instant();
            if (ahora.isBefore(c.getMomento().plus(CIERRA_SOLA))) {
                return;
            }
            Instant fin = c.getMomento().plus(DURACION_SUPUESTA);
            c.setFin(fin);
            c.setFinAuto(true);
            c.setActualizado(ahora);
            comidas.saveAndFlush(c);
            if (ayunos.findByUsuarioIdAndFinIsNull(usuario).isEmpty()) {
                empezarAutomatico(usuario, fin);
            }
        });
        cerrarSiPasoElMaximo(usuario);
    }

    /**
     * Guarda una comida cerrada [inicio, fin]. Si cae dentro del ayuno en marcha, lo corta y empieza otro al
     * terminar; si es lo ultimo que paso y no hay ayuno, empieza uno; si es historia vieja, solo se anota.
     */
    private Comida registrarComida(Long usuario, Instant inicio, Instant fin, boolean sinInicio, String tipo,
            Instant ahora) {
        exigirComida(inicio, fin, ahora);
        if (comidas.cruces(usuario, NINGUNO, inicio, finPunto(inicio, fin)) > 0) {
            throw new ValidationException(Msj.comidaInvalida, CodigoError.DATO_INVALIDO);
        }
        Optional<Ayuno> activo = ayunos.findByUsuarioIdAndFinIsNull(usuario);
        if (seCruzaConAyunos(usuario, inicio, finPunto(inicio, fin), activo.map(Ayuno::getId).orElse(NINGUNO))) {
            throw new ValidationException(Msj.comidaEnAyuno, CodigoError.DATO_INVALIDO);
        }
        Comida c = nueva(usuario, inicio, tipo, ahora);
        c.setFin(fin);
        c.setSinInicio(sinInicio);
        if (activo.isPresent()) {
            Ayuno a = activo.get();
            if (inicio.isAfter(a.getInicio())) {
                cortar(a, inicio, c);
                comidas.saveAndFlush(c);
                empezarAutomatico(usuario, fin);
                return c;
            }
            if (fin.isAfter(a.getInicio())) {
                throw new ValidationException(Msj.comidaEnAyuno, CodigoError.DATO_INVALIDO);
            }
            return c;
        }
        boolean ultima = comidas.findFirstByUsuarioIdAndTipoNotOrderByMomentoDesc(usuario, SIN_CALORIAS)
                .map(x -> !x.getMomento().isAfter(fin)).orElse(true)
                && ayunos.findFirstByUsuarioIdAndFinNotNullOrderByFinDesc(usuario)
                        .map(x -> !x.getFin().isAfter(fin)).orElse(true);
        comidas.saveAndFlush(c);
        if (ultima) {
            empezarAutomatico(usuario, fin);
        }
        return c;
    }

    /** Termina el ayuno en `cuando`; si fue una pausa corta, no lo guarda. Deja una foto en la comida. */
    private void cortar(Ayuno a, Instant cuando, Comida c) {
        c.setCortoInicio(a.getInicio());
        c.setCortoMeta(a.getMetaHoras());
        c.setCortoProtocolo(a.getProtocolo());
        c.setCortoAutomatico(a.isAutomatico());
        if (Duration.between(a.getInicio(), cuando).compareTo(minimoDe(a)) < 0) {
            ayunos.delete(a);
            ayunos.flush();
            c.setCortoAyunoId(null);
            return;
        }
        a.setFin(min(cuando, a.getInicio().plus(MAXIMO)));
        ayunos.saveAndFlush(a);
        c.setCortoAyunoId(a.getId());
    }

    /** Vuelve a poner en marcha el ayuno que una comida corto. */
    private void restaurar(Long usuario, Comida c) {
        if (c.getCortoInicio() == null || ayunos.findByUsuarioIdAndFinIsNull(usuario).isPresent()) {
            return;
        }
        Optional<Ayuno> guardado = Optional.ofNullable(c.getCortoAyunoId()).flatMap(ayunos::findById);
        if (guardado.isPresent()) {
            guardado.get().setFin(null);
            ayunos.saveAndFlush(guardado.get());
            return;
        }
        Ayuno a = new Ayuno();
        a.setId(UUID.randomUUID());
        a.setUsuarioId(usuario);
        a.setProtocolo(c.getCortoProtocolo());
        a.setMetaHoras(c.getCortoMeta());
        a.setInicio(c.getCortoInicio());
        a.setAutomatico(Boolean.TRUE.equals(c.getCortoAutomatico()));
        a.setCreation(reloj.instant());
        ayunos.saveAndFlush(a);
    }

    /** El ayuno que empieza solo al terminar de comer, con la meta del horario o la del ultimo ayuno. */
    private void empezarAutomatico(Long usuario, Instant inicio) {
        String protocolo = "16:8";
        BigDecimal meta = BigDecimal.valueOf(16);
        Optional<HorarioAyuno> h = horarios.findById(usuario);
        Optional<Ayuno> ultimo = ayunos.findFirstByUsuarioIdAndFinNotNullOrderByFinDesc(usuario);
        if (h.isPresent()) {
            protocolo = h.get().getProtocolo();
            meta = h.get().getMetaHoras();
        } else if (ultimo.isPresent()) {
            protocolo = ultimo.get().getProtocolo();
            meta = ultimo.get().getMetaHoras();
        }
        Ayuno a = new Ayuno();
        a.setId(UUID.randomUUID());
        a.setUsuarioId(usuario);
        a.setProtocolo(protocolo);
        a.setMetaHoras(meta.setScale(1, RoundingMode.HALF_UP));
        a.setInicio(inicio);
        a.setAutomatico(true);
        a.setCreation(reloj.instant());
        ayunos.saveAndFlush(a);
    }

    /** Un ayuno automatico mas corto que la mitad de su meta es una pausa entre comidas; uno a mano, 1 h. */
    static Duration minimoDe(Ayuno a) {
        if (!a.isAutomatico()) {
            return MINIMO;
        }
        Duration mitad = Duration.ofMinutes(a.getMetaHoras().multiply(BigDecimal.valueOf(30)).longValue());
        return mitad.compareTo(MINIMO) > 0 ? mitad : MINIMO;
    }

    private boolean seCruzaConAyunos(Long usuario, Instant inicio, Instant fin, UUID salvo) {
        return ayunos.queSeCruzan(usuario, inicio, fin).stream().anyMatch(a -> !a.getId().equals(salvo));
    }

    private void exigirMarca(Instant t) {
        Instant ahora = reloj.instant();
        if (t.isAfter(ahora) || t.isBefore(ahora.minus(MARCAR_ATRAS))) {
            throw new ValidationException(Msj.comidaInvalida, CodigoError.DATO_INVALIDO);
        }
    }

    private static void exigirComida(Instant inicio, Instant fin, Instant ahora) {
        Duration dura = Duration.between(inicio, fin);
        if (dura.isNegative() || dura.compareTo(COMIDA_MAXIMA) > 0 || fin.isAfter(ahora)
                || inicio.isBefore(ahora.minus(COMIDA_ATRAS))) {
            throw new ValidationException(Msj.comidaInvalida, CodigoError.DATO_INVALIDO);
        }
    }

    /** Una comida de duracion cero ocupa un segundo, para que los cruces la vean. */
    private static Instant finPunto(Instant inicio, Instant fin) {
        return fin.isAfter(inicio) ? fin : inicio.plusSeconds(1);
    }

    private Comida nueva(Long usuario, Instant momento, String tipo, Instant ahora) {
        Comida c = new Comida();
        c.setId(UUID.randomUUID());
        c.setUsuarioId(usuario);
        c.setMomento(momento);
        c.setTipo(tipo);
        c.setCreation(ahora);
        c.setActualizado(ahora);
        return c;
    }

    private static String tipoDe(ComerDTO d) {
        return d == null || d.tipo() == null ? "comida" : d.tipo();
    }

    private MisAyunosDTO guardarYLeer(Long usuario, Comida c) {
        comidas.saveAndFlush(c);
        return mios(usuario);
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
