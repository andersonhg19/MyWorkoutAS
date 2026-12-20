package com.myworkoutas.entreno.motivacion;

import com.myworkoutas.entreno.motivacion.Reglas.Entreno;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/**
 * Los anillos: un dia cuenta cuando se cierran todas las metas de ese dia. Codigo puro, como {@link Reglas}.
 * Los minutos son los del entreno completo, los mismos que marca la caminadora.
 */
public final class Anillos {

    /** Antes de que las metas mandaran, un dia contaba desde 10 minutos. Los dias viejos se quedan como estaban. */
    static final int MINUTOS_REGLA_ANTERIOR = 10;
    private static final int SESION_POR_DEFECTO = 30;
    private static final double PESO_POR_DEFECTO = 70;
    /** Caminar a paso medio: 3,3 MET (Compendium 2011) y unos 100 pasos por minuto (Tudor-Locke 2018). */
    private static final double MET_CAMINAR = 3.3;
    private static final int PASOS_POR_MINUTO = 100;

    private Anillos() {}

    /** Lo que la persona se propuso para un dia; null = esa meta no la quiere. */
    public record Metas(Integer minutos, Integer kcal, Integer pasos, BigDecimal km) {
        public boolean ninguna() {
            return minutos == null && kcal == null && pasos == null && km == null;
        }
    }

    /** Lo hecho en un dia. {@code metros} 0 = no hubo caminadora. */
    public record Hecho(int segundos, int kcal, int pasos, int metros) {
        static final Hecho NADA = new Hecho(0, 0, 0, 0);

        public int minutos() {
            return segundos / 60;
        }

        Hecho mas(Hecho o) {
            return new Hecho(segundos + o.segundos, kcal + o.kcal, pasos + o.pasos, metros + o.metros);
        }
    }

    /**
     * Las de partida, para quien no ha puesto ninguna: se cierran con terminar la sesion que dijo que podia hacer.
     */
    public static Metas porDefecto(Integer minutosDeSesion, BigDecimal pesoKg) {
        int sesion = minutosDeSesion == null ? SESION_POR_DEFECTO : minutosDeSesion;
        int minutos = Math.max(10, Math.min(60, sesion * 7 / 10 / 5 * 5));
        double peso = pesoKg == null ? PESO_POR_DEFECTO : pesoKg.doubleValue();
        int kcal = Math.max(50, (int) (minutos * MET_CAMINAR * 3.5 * peso / 200 / 25) * 25);
        return new Metas(minutos, kcal, Math.max(1000, minutos * PASOS_POR_MINUTO / 500 * 500), null);
    }

    /** Lo de cada dia. Si dos entrenos se solapan, el rato compartido se cuenta una vez (lo apuntado a mano no trae hora). */
    public static Map<LocalDate, Hecho> porDia(List<Entreno> entrenos) {
        Map<LocalDate, Hecho> dias = new TreeMap<>();
        Instant ocupadoHasta = Instant.EPOCH;
        for (Entreno e : entrenos.stream().sorted(Comparator.comparing(Entreno::inicio)).toList()) {
            double parte = 1;
            if (!e.manual()) {
                Instant comun = ocupadoHasta.isBefore(e.fin()) ? ocupadoHasta : e.fin();
                long solape = Math.max(0, Duration.between(e.inicio(), comun).getSeconds());
                parte = e.segundos() <= 0 ? 0 : Math.max(0, e.segundos() - solape) / (double) e.segundos();
                if (e.fin().isAfter(ocupadoHasta)) ocupadoHasta = e.fin();
            }
            dias.merge(e.dia(), new Hecho(de(e.segundos(), parte), de(e.kcal(), parte), de(e.pasos(), parte),
                    de(e.metros(), parte)), Hecho::mas);
        }
        return dias;
    }

    private static int de(int valor, double parte) {
        return (int) Math.round(valor * parte);
    }

    /**
     * Cuanto del dia va, de 0 a 100: el promedio de los anillos. 100 solo si estan todos cerrados.
     * No se pide lo que ese dia no se podia medir: pasos y distancia sin caminadora, kcal de algo apuntado a mano.
     *
     * @param m null = un dia de antes de las metas
     */
    public static int parte(Hecho h, Metas m) {
        if (h == null || h.segundos() <= 0) return 0;
        if (m == null) return Math.min(100, h.minutos() * 100 / MINUTOS_REGLA_ANTERIOR);
        List<Double> partes = new ArrayList<>();
        if (m.minutos() != null) partes.add(h.minutos() / (double) m.minutos());
        if (m.kcal() != null && h.kcal() > 0) partes.add(h.kcal() / (double) m.kcal());
        if (m.pasos() != null && h.pasos() > 0) partes.add(h.pasos() / (double) m.pasos());
        if (m.km() != null && h.metros() > 0) partes.add(km(h).doubleValue() / m.km().doubleValue());
        /* Solo metas de caminadora y hoy hizo otra cosa: cuentan los minutos de partida. */
        if (partes.isEmpty()) partes.add(h.minutos() / (double) porDefecto(null, null).minutos());
        return (int) Math.floor(partes.stream().mapToDouble(p -> Math.min(1, p)).average().orElse(0) * 100 + 1e-9);
    }

    public static boolean cerrados(Hecho h, Metas m) {
        return parte(h, m) >= 100;
    }

    /** Con un decimal, como lo muestra la app: 2,96 km se lee 3,0 y cierra una meta de 3. */
    public static BigDecimal km(Hecho h) {
        return BigDecimal.valueOf(h.metros()).movePointLeft(3).setScale(1, RoundingMode.HALF_UP);
    }
}
