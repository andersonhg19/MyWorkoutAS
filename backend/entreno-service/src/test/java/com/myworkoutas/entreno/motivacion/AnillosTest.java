package com.myworkoutas.entreno.motivacion;

import com.myworkoutas.entreno.motivacion.Anillos.Hecho;
import com.myworkoutas.entreno.motivacion.Anillos.Metas;
import com.myworkoutas.entreno.motivacion.Reglas.Entreno;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

@DisplayName("Los anillos: un dia cuenta cuando se cierran sus metas")
class AnillosTest {

    private static final LocalDate DIA = LocalDate.of(2026, 3, 2);
    private static final Instant T = Instant.parse("2026-03-02T23:00:00Z");
    private static final Metas TRES = new Metas(20, 100, 2000, null);

    private static Entreno entreno(int desde, int segundos, boolean manual) {
        return new Entreno(T.plusSeconds(desde), T.plusSeconds(desde + segundos), DIA, segundos, manual,
                segundos / 10, segundos, segundos);
    }

    @Test
    @DisplayName("dos entrenos solapados se cuentan una vez, tambien en kcal, pasos y metros; sumar dos cortos si vale")
    void solapados() {
        Map<LocalDate, Hecho> m = Anillos.porDia(List.of(entreno(600, 1200, false), entreno(0, 1200, false),
                entreno(3600, 300, true)));
        assertThat(m).containsExactly(Map.entry(DIA, new Hecho(2100, 210, 2100, 2100)));
        assertThat(m.get(DIA).minutos()).isEqualTo(35);
    }

    @Test
    @DisplayName("lo apuntado a mano no tiene hora real: no se come lo de la cinta ni al reves")
    void manuales() {
        assertThat(Anillos.porDia(List.of(entreno(0, 1200, false), entreno(-600, 1800, true),
                entreno(-600, 1800, true))).get(DIA).minutos()).isEqualTo(80);
    }

    @Test
    @DisplayName("falta un anillo, el dia no cuenta; pasarse en uno no tapa a otro")
    void todos() {
        assertThat(Anillos.cerrados(new Hecho(1200, 100, 2000, 1500), TRES)).isTrue();
        assertThat(Anillos.cerrados(new Hecho(6000, 900, 1999, 9000), TRES)).isFalse();
        assertThat(Anillos.parte(new Hecho(6000, 900, 1999, 9000), TRES)).isEqualTo(99);
        assertThat(Anillos.parte(new Hecho(600, 50, 1000, 700), TRES)).isEqualTo(50);
        assertThat(Anillos.parte(null, TRES)).isZero();
    }

    @Test
    @DisplayName("sin caminadora no se piden pasos ni distancia; a mano tampoco kcal")
    void loQueNoSeMide() {
        Metas cuatro = new Metas(20, 100, 2000, new BigDecimal("3.0"));
        assertThat(Anillos.cerrados(new Hecho(1200, 100, 0, 0), cuatro)).isTrue();
        assertThat(Anillos.cerrados(new Hecho(1200, 0, 0, 0), cuatro)).isTrue();
        Metas soloCinta = new Metas(null, null, 2000, null);
        assertThat(Anillos.cerrados(new Hecho(1200, 100, 0, 0), soloCinta)).isTrue();
        assertThat(Anillos.cerrados(new Hecho(600, 100, 0, 0), soloCinta)).isFalse();
    }

    @Test
    @DisplayName("la distancia se compara como se lee en pantalla, con un decimal")
    void distancia() {
        Metas tres = new Metas(null, null, null, new BigDecimal("3.0"));
        assertThat(Anillos.cerrados(new Hecho(1200, 0, 0, 2950), tres)).isTrue();
        assertThat(Anillos.cerrados(new Hecho(1200, 0, 0, 2949), tres)).isFalse();
    }

    @Test
    @DisplayName("los dias de antes de las metas siguen contando desde 10 minutos")
    void antes() {
        assertThat(Anillos.cerrados(new Hecho(600, 1, 0, 0), null)).isTrue();
        assertThat(Anillos.cerrados(new Hecho(599, 1, 0, 0), null)).isFalse();
    }

    @ParameterizedTest(name = "sesion de {0} min y {1} kg: {2} min, {3} kcal, {4} pasos")
    @CsvSource(value = {"30,80,20,75,2000", "30,90,20,100,2000", "20,60,10,50,1000", "10,60,10,50,1000", "60,80,40,175,4000",
            "120,80,60,275,6000", "null,null,20,75,2000"}, nullValues = "null")
    void porDefecto(Integer sesion, BigDecimal peso, int minutos, int kcal, int pasos) {
        assertThat(Anillos.porDefecto(sesion, peso)).isEqualTo(new Metas(minutos, kcal, pasos, null));
    }
}
