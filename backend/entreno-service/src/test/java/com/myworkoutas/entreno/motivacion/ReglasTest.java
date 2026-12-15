package com.myworkoutas.entreno.motivacion;

import com.myworkoutas.entreno.motivacion.Reglas.Entreno;
import com.myworkoutas.entreno.motivacion.Reglas.Meta;
import com.myworkoutas.entreno.motivacion.Reglas.Paso;
import com.myworkoutas.entreno.motivacion.Reglas.Pausa;
import com.myworkoutas.entreno.motivacion.Reglas.Racha;
import com.myworkoutas.entreno.motivacion.Reglas.Semana;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

@DisplayName("Reglas de constancia: las tablas de documentación/motivacion-y-diseno.md §4")
class ReglasTest {

    private static final LocalDate LUNES = LocalDate.of(2026, 3, 2);
    private static final LocalDate HACE_RATO = LocalDate.of(2026, 1, 5);

    @ParameterizedTest(name = "N={0} M={1}, {2} dias y {3} min = {4} puntos")
    @CsvSource({"2,40,2,40,100", "3,60,2,45,69", "3,60,3,60,100", "3,60,7,420,100", "4,150,2,120,59",
            "4,150,4,120,94", "3,60,0,0,0"})
    void puntos(int n, int m, int dias, int minutos, int esperado) {
        assertThat(Reglas.puntos(dias, n, minutos, m)).isEqualTo(esperado);
    }

    @ParameterizedTest(name = "con N=3 y llegando el {0} de marzo se piden {1} dias")
    @CsvSource({"2,3", "5,2", "8,1"})
    void primeraSemana(int dia, int esperado) {
        assertThat(Reglas.metaDePrimeraSemana(3, LocalDate.of(2026, 3, dia))).isEqualTo(esperado);
    }

    @Nested
    @DisplayName("la semana")
    class LaSemana {

        @Test
        @DisplayName("un dia cuenta desde 10 minutos y como mucho puntuan 60 por dia")
        void topes() {
            Semana s = Reglas.semana(LUNES, Map.of(LUNES, 9, LUNES.plusDays(1), 90, LUNES.plusDays(2), 90),
                    new Meta(4, 150), List.of(), HACE_RATO);

            assertThat(s.dias()).isEqualTo(2);
            assertThat(s.minutos()).isEqualTo(189);
            assertThat(s.puntos()).isEqualTo(Reglas.puntos(2, 4, 129, 150));
            assertThat(s.cumplida()).isFalse();
        }

        @Test
        @DisplayName("dos entrenos solapados se cuentan una vez; sumar dos cortos si vale")
        void solapados() {
            Instant t = Instant.parse("2026-03-02T23:00:00Z");
            Map<LocalDate, Integer> m = Reglas.minutosPorDia(List.of(
                    new Entreno(t.plusSeconds(600), t.plusSeconds(1800), LUNES, 1200, false),
                    new Entreno(t, t.plusSeconds(1200), LUNES, 1200, false),
                    new Entreno(t.plusSeconds(3600), t.plusSeconds(3900), LUNES, 300, true)));

            assertThat(m).containsExactly(Map.entry(LUNES, 35));
        }

        @Test
        @DisplayName("lo apuntado a mano no tiene hora real: no se come lo de la cinta ni al reves")
        void manuales() {
            Instant t = Instant.parse("2026-03-02T23:00:00Z");
            Map<LocalDate, Integer> m = Reglas.minutosPorDia(List.of(
                    new Entreno(t, t.plusSeconds(1200), LUNES, 1200, false),
                    new Entreno(t.minusSeconds(600), t.plusSeconds(1200), LUNES, 1800, true),
                    new Entreno(t.minusSeconds(600), t.plusSeconds(1200), LUNES, 1800, true)));

            assertThat(m).containsExactly(Map.entry(LUNES, 80));
        }
    }

    @Nested
    @DisplayName("la racha")
    class LaRacha {

        /** S = cumplida, N = no cumplida, P = no cumplida con pausa, Q = cumplida en pausa. */
        private Racha racha(String semanas) {
            List<Semana> lista = new ArrayList<>();
            for (char c : semanas.toCharArray()) {
                boolean bien = c == 'S' || c == 'Q';
                lista.add(new Semana(LUNES.plusWeeks(lista.size()), 3, 60, bien ? 3 : 1, 0, 0, bien,
                        c == 'P' || c == 'Q', false));
            }
            return Reglas.racha(lista);
        }

        @Test
        @DisplayName("suma, gana comodin cada 4 cumplidas y nunca guarda mas de 2")
        void comodines() {
            assertThat(racha("SSS")).isEqualTo(new Racha(3, 3, 3, 1, false, Paso.SUMA));
            assertThat(racha("SSSS").comodines()).isEqualTo(2);
            assertThat(racha("SSSSSSSS").comodines()).isEqualTo(2);
        }

        @Test
        @DisplayName("un fallo gasta el comodin y la racha sigue igual")
        void gastaComodin() {
            assertThat(racha("SSN")).isEqualTo(new Racha(2, 2, 2, 0, false, Paso.COMODIN));
        }

        @Test
        @DisplayName("sin comodin entra en regreso: cumplir la retoma, volver a fallar la archiva")
        void regreso() {
            assertThat(racha("SNN")).isEqualTo(new Racha(1, 1, 1, 0, true, Paso.REGRESO));
            assertThat(racha("SNNS")).isEqualTo(new Racha(2, 2, 2, 0, false, Paso.SUMA));
            assertThat(racha("SNNN")).isEqualTo(new Racha(0, 1, 1, 0, false, Paso.ROTA));
        }

        @Test
        @DisplayName("el regreso se da una vez cada 12 semanas")
        void regresoUnaVez() {
            /* comodin, regreso, vuelve, y al fallar otra vez pronto ya no hay red. */
            assertThat(racha("SNNSN").ultimoPaso()).isEqualTo(Paso.ROTA);
        }

        @Test
        @DisplayName("la pausa protege sin gastar nada; cumplir en pausa suma")
        void pausa() {
            assertThat(racha("SSPP")).isEqualTo(new Racha(2, 2, 2, 1, false, Paso.NEUTRA));
            assertThat(racha("SSQ").semanas()).isEqualTo(3);
        }

        @Test
        @DisplayName("sin racha que proteger no se gasta el comodin; la mejor racha se recuerda")
        void sinRacha() {
            assertThat(racha("NN")).isEqualTo(new Racha(0, 0, 0, 1, false, Paso.VACIA));
            assertThat(racha("SSSNNNS")).extracting(Racha::semanas, Racha::mejor).containsExactly(1, 3);
        }
    }

    @Nested
    @DisplayName("la meta de minutos")
    class LaMeta {

        @Test
        @DisplayName("sin 4 semanas de historia se queda; con historia sube entre 5 y 15")
        void sube() {
            Meta m = Reglas.metaInicial(3);
            assertThat(m).isEqualTo(new Meta(3, 60));
            assertThat(Reglas.metaNueva(m, 3, List.of(90, 90, 90), false)).isEqualTo(m);
            assertThat(Reglas.metaNueva(m, 3, List.of(90, 90, 90, 90), false).minutos()).isEqualTo(65);
            assertThat(Reglas.metaNueva(m, 3, List.of(90, 90, 90, 90), true)).isEqualTo(m);
        }

        @Test
        @DisplayName("baja como mucho un 20 % y nunca de 10 minutos por dia")
        void baja() {
            assertThat(Reglas.metaNueva(new Meta(3, 100), 3, List.of(0, 0, 0, 0), false).minutos()).isEqualTo(80);
            assertThat(Reglas.metaNueva(new Meta(3, 30), 3, List.of(0, 0, 0, 0), false).minutos()).isEqualTo(30);
        }

        @Test
        @DisplayName("tiene techo, y cambiar los dias la mete en su rango")
        void techo() {
            assertThat(Reglas.metaNueva(new Meta(5, 145), 5, List.of(400, 400, 400, 400), false).minutos())
                    .isEqualTo(150);
            assertThat(Reglas.metaNueva(new Meta(5, 150), 2, List.of(), false)).isEqualTo(new Meta(2, 80));
            assertThat(Reglas.metaDeRegreso(new Meta(4, 130))).isEqualTo(new Meta(2, 65));
            assertThat(Reglas.metaDeRegreso(new Meta(2, 20))).isEqualTo(new Meta(2, 20));
        }
    }

    @Test
    @DisplayName("reto juntos: 80 % de las metas, y nadie aporta mas que la suya")
    void reto() {
        assertThat(Reglas.metaDelReto(List.of(con(3, 0), con(3, 0)))).isEqualTo(5);
        assertThat(Reglas.metaDelReto(List.of(con(3, 0), con(3, 0), con(2, 0), con(4, 0)))).isEqualTo(10);
        assertThat(Reglas.avanceDelReto(List.of(con(3, 7), con(3, 1)))).isEqualTo(4);
    }

    @Test
    @DisplayName("una pausa toca la semana si comparte al menos un dia")
    void pausaToca() {
        Pausa p = new Pausa(LUNES.plusDays(6), LUNES.plusDays(8), false);
        assertThat(p.dias()).isEqualTo(3);
        assertThat(p.toca(LUNES)).isTrue();
        assertThat(p.toca(LUNES.plusWeeks(1))).isTrue();
        assertThat(p.toca(LUNES.plusWeeks(2))).isFalse();
        assertThat(p.toca(LUNES.minusWeeks(1))).isFalse();
        assertThat(p.incluye(LUNES)).isFalse();
        assertThat(p.incluye(LUNES.plusDays(9))).isFalse();
    }

    private static Semana con(int meta, int dias) {
        return new Semana(LUNES, meta, 60, dias, 0, 0, dias >= meta, false, false);
    }
}
