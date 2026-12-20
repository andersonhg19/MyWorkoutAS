package com.myworkoutas.entreno.semana;

import com.fasterxml.jackson.databind.JsonNode;
import com.myworkoutas.entreno.enums.Message.Msj;
import com.myworkoutas.entreno.exception.ValidationException;
import com.myworkoutas.entreno.motivacion.Anillos;
import com.myworkoutas.entreno.motivacion.Reglas;
import com.myworkoutas.entreno.motivacion.Reglas.Entreno;
import com.myworkoutas.entreno.motivacion.Reglas.Meta;
import com.myworkoutas.entreno.motivacion.Reglas.Pausa;
import com.myworkoutas.entreno.motivacion.Reglas.Semana;
import com.myworkoutas.entreno.perfil.Perfil;
import com.myworkoutas.entreno.perfil.PerfilService;
import com.myworkoutas.entreno.sesion.SesionRepository;
import com.myworkoutas.entreno.util.CodigoError;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

@Service
public class SemanaService {

    private static final int SEMANAS_A_LA_VISTA = 8;
    /** Hasta el lunes a mediodia se espera lo que un dispositivo sin red aun no subio. */
    private static final int HORA_DE_CIERRE = 12;
    private static final int PAUSA_LARGA = 14;
    private static final int DIAS_DE_CALENDARIO = 400;

    private final SesionRepository sesiones;
    private final MetaRepository metas;
    private final PausaRepository pausas;
    private final PerfilService perfiles;
    private final ProtectorRepository protectores;
    private final MetaDiaRepository metasDia;
    private final Clock reloj;

    public SemanaService(SesionRepository sesiones, MetaRepository metas, PausaRepository pausas,
                         PerfilService perfiles, ProtectorRepository protectores, MetaDiaRepository metasDia,
                         Clock reloj) {
        this.sesiones = sesiones;
        this.metas = metas;
        this.pausas = pausas;
        this.perfiles = perfiles;
        this.protectores = protectores;
        this.metasDia = metasDia;
        this.reloj = reloj;
    }

    /** Todo lo de una persona, ya calculado. {@code semanas} va de la primera a la actual. */
    record Historia(LocalDateTime ahora, Map<LocalDate, Anillos.Hecho> hecho, Map<LocalDate, Integer> minutos,
                    Set<LocalDate> cumplidos, TreeMap<LocalDate, Anillos.Metas> metasDia, List<Semana> semanas,
                    List<PausaDeRacha> pausas) {

        Semana actual() {
            return semanas.get(semanas.size() - 1);
        }

        boolean enPausaHoy() {
            return pausas.stream().anyMatch(p -> p.regla().incluye(ahora.toLocalDate()));
        }
    }

    @Transactional
    public MiSemanaDTO mia(Long usuario) {
        Perfil p = perfiles.exigir(usuario);
        Historia h = historia(p, true);
        Semana actual = h.actual();
        List<Integer> dias = IntStream.range(0, 7)
                .mapToObj(d -> h.minutos().getOrDefault(actual.lunes().plusDays(d), 0)).toList();
        List<Semana> anteriores = h.semanas().subList(
                Math.max(0, h.semanas().size() - 1 - SEMANAS_A_LA_VISTA), h.semanas().size() - 1);
        LocalDate hoy = h.ahora().toLocalDate();
        PausaDTO pausa = h.pausas().stream().filter(x -> !x.getHasta().isBefore(hoy)).findFirst()
                .map(x -> new PausaDTO(x.getDesde(), x.getHasta(), x.getMotivo())).orElse(null);
        return new MiSemanaDTO(hoy, actual, dias, Reglas.racha(paraLaRacha(h)), pausa, anteriores,
                rachaDias(p, h));
    }

    private RachaDiasDTO rachaDias(Perfil p, Historia h) {
        Long usuario = p.getUsuarioId();
        List<LocalDate> usados = protectores.usados(usuario);
        Reglas.RachaDias r = Reglas.rachaPorDias(h.semanas(), abiertas(h), h.cumplidos(),
                protectores.ganados(usuario), usados);
        LocalDate hoy = h.ahora().toLocalDate();
        Map<LocalDate, RachaDiasDTO.Dia> actividad = new TreeMap<>();
        h.hecho().forEach((d, x) -> {
            if (!d.isBefore(hoy.minusDays(DIAS_DE_CALENDARIO))) {
                actividad.put(d, RachaDiasDTO.Dia.de(x, Anillos.parte(x, rigen(h.metasDia(), d))));
            }
        });
        return new RachaDiasDTO(r.dias(), r.mejor(), r.protectores(), h.cumplidos().contains(hoy),
                usados.contains(hoy), rigen(h.metasDia(), hoy), metasElegidas(p).ninguna(), actividad, usados);
    }

    /** null = ese dia fue antes de que las metas mandaran. */
    private static Anillos.Metas rigen(TreeMap<LocalDate, Anillos.Metas> metas, LocalDate dia) {
        Map.Entry<LocalDate, Anillos.Metas> e = metas.floorEntry(dia);
        return e == null ? null : e.getValue();
    }

    /** Las del perfil desde hoy; las de los dias pasados no se tocan. */
    private TreeMap<LocalDate, Anillos.Metas> metasDelDia(Perfil p, LocalDate hoy) {
        TreeMap<LocalDate, Anillos.Metas> todas = metasDia.todas(p.getUsuarioId());
        Anillos.Metas m = metasElegidas(p);
        if (m.ninguna()) {
            JsonNode sesion = p.getEntreno() == null ? null : p.getEntreno().path("minutos");
            m = Anillos.porDefecto(sesion != null && sesion.isInt() ? sesion.asInt() : null, p.getPesoKg());
        }
        if (!m.equals(rigen(todas, hoy))) {
            metasDia.regir(p.getUsuarioId(), hoy, m);
            todas.put(hoy, m);
        }
        return todas;
    }

    /** Lo que la persona puso en "Mis metas". Un valor que no sea un numero positivo es como no ponerlo. */
    static Anillos.Metas metasElegidas(Perfil p) {
        JsonNode m = p.getEntreno() == null ? null : p.getEntreno().path("metas");
        if (m == null) return new Anillos.Metas(null, null, null, null);
        return new Anillos.Metas(entero(m.path("minutosDia")), entero(m.path("kcalDia")), entero(m.path("pasosDia")),
                m.path("kmDia").isNumber() && m.path("kmDia").asDouble() >= 0.1 && m.path("kmDia").asDouble() < 1000
                        ? m.path("kmDia").decimalValue().setScale(1, RoundingMode.HALF_UP) : null);
    }

    private static Integer entero(JsonNode n) {
        return n.isInt() && n.asInt() > 0 ? n.asInt() : null;
    }

    /** La semana en curso y, el lunes hasta mediodia, tambien la pasada. */
    private static int abiertas(Historia h) {
        return 1 + (sinCerrar(h) ? 1 : 0);
    }

    private static boolean sinCerrar(Historia h) {
        return h.ahora().toLocalDate().equals(h.actual().lunes()) && h.ahora().getHour() < HORA_DE_CIERRE;
    }

    /** Cubre el dia de hoy con un protector: un descanso de mas que no rompe la racha. */
    @Transactional
    public MiSemanaDTO proteger(Long usuario) {
        RachaDiasDTO r = mia(usuario).rachaDias();
        LocalDate hoy = hoy(usuario);
        if (!r.hoyHecho() && !r.hoyProtegido()) {
            if (r.protectores() < 1) throw new ValidationException(Msj.sinProtectores, CodigoError.DATO_INVALIDO);
            protectores.usar(usuario, hoy);
        }
        return mia(usuario);
    }

    @Transactional
    public MiSemanaDTO desproteger(Long usuario) {
        protectores.quitar(usuario, hoy(usuario));
        return mia(usuario);
    }

    /** @return cuantos protectores nuevos dieron las medallas. */
    @Transactional
    public int medallas(Long usuario, List<String> medallas) {
        LocalDate hoy = hoy(usuario);
        return (int) medallas.stream().distinct().filter(m -> protectores.ganar(usuario, m, hoy)).count();
    }

    private LocalDate hoy(Long usuario) {
        return LocalDate.ofInstant(reloj.instant(), perfiles.exigir(usuario).zona());
    }

    @Transactional
    public CasaSemanaDTO casa(Long usuario) {
        Perfil yo = perfiles.exigir(usuario);
        if (yo.getHogar() == null) return null;
        List<Semana> activas = new ArrayList<>();
        List<CasaSemanaDTO.Fila> filas = new ArrayList<>();
        List<Integer> rachas = new ArrayList<>();
        LocalDate lunes = null;
        for (Perfil p : perfiles.deLaCasa(yo)) {
            /* Lo apuntado a mano vale para la racha propia, no para compararse. */
            Historia h = historia(p, false);
            Semana s = h.actual();
            lunes = s.lunes();
            boolean enPausa = h.enPausaHoy();
            if (!enPausa && !s.primera()) activas.add(s);
            Historia completa = historia(p, true);
            rachas.add(Reglas.racha(paraLaRacha(completa)).semanas());
            int racha = rachaDias(p, completa).dias();
            if (Boolean.TRUE.equals(p.getEnTabla())) {
                filas.add(fila(p, s, enPausa, p.getUsuarioId().equals(usuario), racha));
            }
        }
        CasaSemanaDTO.Reto reto = null;
        if (activas.size() >= 2) {
            int meta = Reglas.metaDelReto(activas);
            int avance = Reglas.avanceDelReto(activas);
            reto = new CasaSemanaDTO.Reto(meta, avance, avance >= meta);
        }
        long comparables = filas.stream().filter(f -> "ACTIVA".equals(f.estado())).count();
        return new CasaSemanaDTO(yo.getHogar().getNombre(), yo.getHogar().getCodigo(), lunes, reto,
                comparables >= 2 ? conLugar(filas) : filas,
                rachas.size() >= 2 ? rachas.stream().min(Integer::compare).orElse(0) : null);
    }

    private static CasaSemanaDTO.Fila fila(Perfil p, Semana s, boolean enPausa, boolean yo, int racha) {
        String estado = enPausa ? "EN_PAUSA" : s.primera() ? "PRIMERA_SEMANA" : "ACTIVA";
        return new CasaSemanaDTO.Fila(p.getNombre(), yo, estado, null,
                "ACTIVA".equals(estado) ? s.puntos() : null, s.dias(), s.meta(), racha);
    }

    /** Empate = mismo lugar, sin desempate: 100, 100 y 77 son 1, 1 y 3. */
    private static List<CasaSemanaDTO.Fila> conLugar(List<CasaSemanaDTO.Fila> filas) {
        return filas.stream()
                .sorted(Comparator.comparing((CasaSemanaDTO.Fila f) -> f.puntos() == null)
                        .thenComparing(f -> f.puntos() == null ? 0 : -f.puntos())
                        .thenComparing(CasaSemanaDTO.Fila::nombre))
                .map(f -> f.puntos() == null ? f : new CasaSemanaDTO.Fila(f.nombre(), f.yo(), f.estado(),
                        1 + (int) filas.stream().filter(o -> o.puntos() != null && o.puntos() > f.puntos()).count(),
                        f.puntos(), f.dias(), f.meta(), f.racha()))
                .toList();
    }

    /** La semana pasada sin cumplir no cuenta hasta su cierre, y la actual solo cuando ya se cumplio. */
    private static List<Semana> paraLaRacha(Historia h) {
        List<Semana> lista = new ArrayList<>(h.semanas());
        if (!h.actual().cumplida()) {
            lista.remove(lista.size() - 1);
            if (sinCerrar(h) && !lista.isEmpty() && !lista.get(lista.size() - 1).cumplida()) {
                lista.remove(lista.size() - 1);
            }
        }
        return lista;
    }

    Historia historia(Perfil p, boolean conManuales) {
        LocalDateTime ahora = LocalDateTime.ofInstant(reloj.instant(), p.zona());
        LocalDate primerLunes = Reglas.lunesDe(p.getLlegada());
        List<Entreno> entrenos = sesiones.paraReglas(p.getUsuarioId(), primerLunes);
        List<PausaDeRacha> misPausas = pausas.findByUsuarioIdOrderByDesdeAsc(p.getUsuarioId());
        List<Pausa> reglasDePausa = misPausas.stream().map(PausaDeRacha::regla).toList();
        LocalDate lunesActual = Reglas.lunesDe(ahora.toLocalDate());
        Map<LocalDate, Anillos.Hecho> todos = Anillos.porDia(entrenos);
        TreeMap<LocalDate, Meta> porLunes = metasHasta(p, lunesActual, enMinutos(todos), reglasDePausa);
        TreeMap<LocalDate, Anillos.Metas> delDia = metasDelDia(p, ahora.toLocalDate());

        Map<LocalDate, Anillos.Hecho> hecho = conManuales ? todos
                : Anillos.porDia(entrenos.stream().filter(e -> !e.manual()).toList());
        Map<LocalDate, Integer> minutos = enMinutos(hecho);
        Set<LocalDate> cumplidos = hecho.entrySet().stream()
                .filter(e -> Anillos.cerrados(e.getValue(), rigen(delDia, e.getKey())))
                .map(Map.Entry::getKey).collect(Collectors.toSet());
        List<Semana> semanas = new ArrayList<>();
        for (LocalDate l = primerLunes; !l.isAfter(lunesActual); l = l.plusWeeks(1)) {
            semanas.add(Reglas.semana(l, minutos, cumplidos, porLunes.floorEntry(l).getValue(), reglasDePausa,
                    p.getLlegada()));
        }
        return new Historia(ahora, hecho, minutos, cumplidos, delDia, semanas, misPausas);
    }

    private static Map<LocalDate, Integer> enMinutos(Map<LocalDate, Anillos.Hecho> hecho) {
        Map<LocalDate, Integer> m = new TreeMap<>();
        hecho.forEach((d, h) -> m.put(d, h.minutos()));
        return m;
    }

    /** Las metas guardadas mas las que falten: cada lunes nuevo fija la suya la primera vez que alguien mira. */
    private TreeMap<LocalDate, Meta> metasHasta(Perfil p, LocalDate lunesActual, Map<LocalDate, Integer> minutos,
                                                List<Pausa> pausasDelPerfil) {
        TreeMap<LocalDate, Meta> porLunes = new TreeMap<>();
        metas.findByUsuarioIdOrderByVigenteDesdeAsc(p.getUsuarioId())
                .forEach(m -> porLunes.put(m.getVigenteDesde(), new Meta(m.getDias(), m.getMinutos())));
        Integer elegida = minutosElegidos(p);
        LocalDate l = porLunes.isEmpty() ? Reglas.lunesDe(p.getLlegada()) : porLunes.lastKey().plusWeeks(1);
        for (; !l.isAfter(lunesActual); l = l.plusWeeks(1)) {
            Meta nueva = porLunes.isEmpty()
                    ? (elegida == null ? Reglas.metaInicial(p.getDiasSemana())
                        : Reglas.metaElegida(p.getDiasSemana(), elegida))
                    : siguiente(p, l, porLunes, minutos, pausasDelPerfil, elegida);
            porLunes.put(l, nueva);
            metas.fijar(p.getUsuarioId(), l, nueva.dias(), nueva.minutos());
        }
        Meta actual = porLunes.get(lunesActual);
        if (elegida != null && actual != null) {
            Meta pedida = Reglas.metaElegida(p.getDiasSemana(), elegida);
            if (pedida.minutos() > actual.minutos() || pedida.dias() > actual.dias()) {
                Meta subida = new Meta(Math.max(actual.dias(), pedida.dias()),
                        Math.max(actual.minutos(), pedida.minutos()));
                metas.subir(p.getUsuarioId(), lunesActual, subida.dias(), subida.minutos());
                porLunes.put(lunesActual, subida);
            }
        }
        return porLunes;
    }

    /** Minutos por semana que la persona eligio en "Mis metas"; null = la meta se ajusta sola. */
    static Integer minutosElegidos(Perfil p) {
        JsonNode n = p.getEntreno() == null ? null : p.getEntreno().path("metas").path("minutosSemana");
        return n != null && n.isInt() ? n.asInt() : null;
    }

    private static Meta siguiente(Perfil p, LocalDate lunes, TreeMap<LocalDate, Meta> porLunes,
                                  Map<LocalDate, Integer> minutos, List<Pausa> pausasDelPerfil, Integer elegida) {
        Meta anterior = porLunes.lastEntry().getValue();
        for (Pausa x : pausasDelPerfil) {
            /* El lunes siguiente al fin de la pausa y el otro: dos semanas suaves. */
            LocalDate vuelta = Reglas.lunesDe(x.hasta()).plusWeeks(1);
            if (x.lesion() && x.dias() >= PAUSA_LARGA) {
                if (lunes.equals(vuelta)) return Reglas.metaDeRegreso(anterior);
                if (lunes.equals(vuelta.plusWeeks(1))) return anterior;
            }
        }
        if (elegida != null) return Reglas.metaElegida(p.getDiasSemana(), elegida);
        List<Integer> ultimas = new ArrayList<>();
        for (LocalDate l = lunes.minusWeeks(1); ultimas.size() < 4 && !l.isBefore(p.getLlegada()); l = l.minusWeeks(1)) {
            LocalDate deEsaSemana = l;
            if (pausasDelPerfil.stream().anyMatch(x -> x.toca(deEsaSemana))) continue;
            ultimas.add(IntStream.range(0, 7).map(d -> minutos.getOrDefault(deEsaSemana.plusDays(d), 0)).sum());
        }
        Map.Entry<LocalDate, Meta> antepenultima = porLunes.lowerEntry(porLunes.lastKey());
        boolean acabaDeSubir = antepenultima != null && anterior.minutos() > antepenultima.getValue().minutos();
        return Reglas.metaNueva(anterior, p.getDiasSemana(), ultimas, acabaDeSubir);
    }
}
