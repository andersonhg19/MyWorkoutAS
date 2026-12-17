package com.myworkoutas.entreno.motivacion;

import java.time.DayOfWeek;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.time.temporal.TemporalAdjusters;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/**
 * Las reglas de constancia (documentación/motivacion-y-diseno.md §4). Codigo puro: entran entrenos, metas y
 * pausas; sale la semana y la racha. Nada de esto se guarda, asi que corregir un dato corrige todo lo demas.
 */
public final class Reglas {

    static final int MINUTOS_DIA_ACTIVO = 10;
    static final int TOPE_MINUTOS_DIA = 60;
    static final int TOPE_MINUTOS_SEMANA = 150;
    static final int MAX_COMODINES = 2;
    static final int SEMANAS_POR_COMODIN = 4;
    static final int SEMANAS_ENTRE_REGRESOS = 12;

    private Reglas() {}

    public record Entreno(Instant inicio, Instant fin, LocalDate dia, int segundos, boolean manual) { }

    public record Meta(int dias, int minutos) { }

    public record Pausa(LocalDate desde, LocalDate hasta, boolean lesion) {
        public boolean toca(LocalDate lunes) {
            return !desde.isAfter(lunes.plusDays(6)) && !hasta.isBefore(lunes);
        }
        public boolean incluye(LocalDate dia) {
            return !dia.isBefore(desde) && !dia.isAfter(hasta);
        }
        public long dias() {
            return ChronoUnit.DAYS.between(desde, hasta) + 1;
        }
    }

    /** {@code primera}: la persona llego a mitad de semana; se le pide menos y no puntua. */
    public record Semana(LocalDate lunes, int meta, int metaMinutos, int dias, int minutos, int puntos,
                         boolean cumplida, boolean conPausa, boolean primera) { }

    public enum Paso { SUMA, NEUTRA, COMODIN, REGRESO, ROTA, VACIA }

    public record Racha(int semanas, int mejor, int cumplidas, int comodines, boolean enRegreso, Paso ultimoPaso) { }

    public static LocalDate lunesDe(LocalDate dia) {
        return dia.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
    }

    /**
     * Minutos activos por dia. Si dos entrenos se solapan, el rato compartido se cuenta una vez. Lo apuntado a mano
     * no trae la hora real, solo el dia: ahi no hay solape que descontar.
     */
    public static Map<LocalDate, Integer> minutosPorDia(List<Entreno> entrenos) {
        Map<LocalDate, Integer> segundos = new TreeMap<>();
        Instant ocupadoHasta = Instant.EPOCH;
        for (Entreno e : entrenos.stream().sorted(Comparator.comparing(Entreno::inicio)).toList()) {
            if (e.manual()) {
                segundos.merge(e.dia(), e.segundos(), Integer::sum);
                continue;
            }
            Instant comun = ocupadoHasta.isBefore(e.fin()) ? ocupadoHasta : e.fin();
            long solape = Math.max(0, Duration.between(e.inicio(), comun).getSeconds());
            segundos.merge(e.dia(), (int) Math.max(0, e.segundos() - solape), Integer::sum);
            if (e.fin().isAfter(ocupadoHasta)) ocupadoHasta = e.fin();
        }
        segundos.replaceAll((dia, s) -> s / 60);
        return segundos;
    }

    public static Semana semana(LocalDate lunes, Map<LocalDate, Integer> minutosPorDia, Meta meta,
                                List<Pausa> pausas, LocalDate llegada) {
        int dias = 0;
        int minutos = 0;
        int cuentan = 0;
        for (int d = 0; d < 7; d++) {
            int delDia = minutosPorDia.getOrDefault(lunes.plusDays(d), 0);
            if (delDia >= MINUTOS_DIA_ACTIVO) dias++;
            minutos += delDia;
            cuentan += Math.min(delDia, TOPE_MINUTOS_DIA);
        }
        boolean primera = llegada.isAfter(lunes) && !llegada.isAfter(lunes.plusDays(6));
        int n = primera ? metaDePrimeraSemana(meta.dias(), llegada) : meta.dias();
        int m = primera ? Math.min(meta.minutos(), 20 * n) : meta.minutos();
        return new Semana(lunes, n, m, dias, minutos, puntos(dias, n, cuentan, m), dias >= n,
                pausas.stream().anyMatch(p -> p.toca(lunes)), primera);
    }

    static int metaDePrimeraSemana(int n, LocalDate llegada) {
        int quedan = 8 - llegada.getDayOfWeek().getValue();
        return Math.max(1, (quedan * n + 6) / 7);
    }

    /** 0 a 100: la constancia pesa 70 y los minutos 30. Pasarse de la meta no da nada. */
    static int puntos(int dias, int n, int minutosQueCuentan, int m) {
        double p = 70.0 * Math.min(dias, n) / n + 30.0 * Math.min(minutosQueCuentan, m) / m;
        return (int) Math.floor(p + 0.5);
    }

    /** {@code semanas}: en orden, solo las cerradas (y la actual si ya se cumplio). */
    public static Racha racha(List<Semana> semanas) {
        int largo = 0;
        int mejor = 0;
        int cumplidas = 0;
        int comodines = 1;
        int ultimoRegreso = -SEMANAS_ENTRE_REGRESOS;
        boolean enRegreso = false;
        Paso paso = Paso.VACIA;
        for (int i = 0; i < semanas.size(); i++) {
            Semana s = semanas.get(i);
            if (s.cumplida()) {
                if (enRegreso) ultimoRegreso = i;
                enRegreso = false;
                largo++;
                mejor = Math.max(mejor, largo);
                cumplidas++;
                if (cumplidas % SEMANAS_POR_COMODIN == 0) comodines = Math.min(MAX_COMODINES, comodines + 1);
                paso = Paso.SUMA;
            } else if (s.conPausa()) {
                paso = Paso.NEUTRA;
            } else if (largo == 0) {
                paso = Paso.VACIA;
            } else if (!enRegreso && comodines > 0) {
                comodines--;
                paso = Paso.COMODIN;
            } else if (!enRegreso && i - ultimoRegreso >= SEMANAS_ENTRE_REGRESOS) {
                enRegreso = true;
                paso = Paso.REGRESO;
            } else {
                enRegreso = false;
                largo = 0;
                paso = Paso.ROTA;
            }
        }
        return new Racha(largo, mejor, cumplidas, comodines, enRegreso, paso);
    }

    static final int META_ELEGIDA_MIN = 60;
    static final int META_ELEGIDA_MAX = 420;

    /** La que la persona eligio, dentro de lo sano: 60 a 420 min (OMS 150-300; mas alla, con aviso en la app). */
    public static Meta metaElegida(int dias, int minutos) {
        return new Meta(dias, Math.max(META_ELEGIDA_MIN, Math.min(META_ELEGIDA_MAX, minutos)));
    }

    public static Meta metaInicial(int dias) {
        return new Meta(dias, 20 * dias);
    }

    /**
     * La meta del lunes: sigue lo que la persona hace de verdad, sube despacio y con techo.
     *
     * @param ultimas minutos de las 4 ultimas semanas sin pausa (menos = aun no hay historia)
     * @param acabaDeSubir la meta ya subio el lunes pasado: no sube dos veces seguidas
     */
    public static Meta metaNueva(Meta anterior, int dias, List<Integer> ultimas, boolean acabaDeSubir) {
        int m = anterior.minutos();
        if (ultimas.size() >= 4) {
            List<Integer> o = ultimas.stream().sorted().toList();
            double mediana = (o.get(1) + o.get(2)) / 2.0;
            double techo = acabaDeSubir ? m : m + Math.min(15, Math.max(5, m * 0.10));
            m = (int) (Math.max(Math.min(mediana, techo), m * 0.80) / 5) * 5;
        }
        int techoSemanal = Math.min(40 * dias, TOPE_MINUTOS_SEMANA);
        return new Meta(dias, Math.max(10 * dias, Math.min(techoSemanal, m)));
    }

    /** Dos semanas suaves al volver de una lesion de 14 dias o mas. */
    public static Meta metaDeRegreso(Meta anterior) {
        return new Meta(2, Math.max(20, anterior.minutos() / 10 * 5));
    }

    /** Dias entre todos: el 80 % de lo que se propuso el grupo. */
    public static int metaDelReto(List<Semana> grupo) {
        return (int) Math.ceil(grupo.stream().mapToInt(Semana::meta).sum() * 0.8 - 1e-9);
    }

    /** Nadie aporta mas que su propia meta: la persona mas fuerte no carga con el grupo. */
    public static int avanceDelReto(List<Semana> grupo) {
        return grupo.stream().mapToInt(s -> Math.min(s.dias(), s.meta())).sum();
    }
}
