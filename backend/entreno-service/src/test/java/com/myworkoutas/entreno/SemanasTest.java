package com.myworkoutas.entreno;

import com.fasterxml.jackson.databind.node.ObjectNode;
import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

@DisplayName("Semana, racha, pausa, tabla y reto de punta a punta")
class SemanasTest extends PostgresDeVerdad {

    @BeforeEach
    void laCasa() throws Exception {
        bien(ANA, "/v1/perfil/save", perfil("Ana", 3));
        bien(BETO, "/v1/perfil/save", perfil("Beto", 2));
        bien(ANA, "/v1/casa/save", Map.of("nombre", "Casa"));
        /* Directo a la base: el freno de intentos de /unirse recuerda entre pruebas. */
        jdbc.update("UPDATE mwas_perfil SET hogar_id = (SELECT id FROM mwas_hogar)");
    }

    private JsonNode mia(long usuario) throws Exception {
        return bien(usuario, "/v1/semana/mia", null);
    }

    private void cumplir(long usuario, String... dias) throws Exception {
        for (String d : dias) entrenar(usuario, d, 20);
    }

    @Test
    @DisplayName("la semana se llena, cumple y la racha suma en el momento")
    void cumple() throws Exception {
        JsonNode s = mia(ANA);
        assertThat(s.at("/semana/meta").asInt()).isEqualTo(3);
        assertThat(s.at("/racha/semanas").asInt()).isZero();

        cumplir(ANA, "2026-03-02", "2026-03-04", "2026-03-06");
        s = mia(ANA);
        assertThat(s.get("minutosPorDia").toString()).isEqualTo("[20,0,20,0,20,0,0]");
        assertThat(s.at("/semana/puntos").asInt()).isEqualTo(100);
        assertThat(s.at("/semana/cumplida").asBoolean()).isTrue();
        assertThat(s.at("/racha/semanas").asInt()).isEqualTo(1);
        assertThat(s.at("/racha/comodines").asInt()).isEqualTo(1);
    }

    @Test
    @DisplayName("el lunes por la manana la semana fallada aun no gasta el comodin; a mediodia si")
    void cierreDelLunes() throws Exception {
        cumplir(ANA, "2026-03-02", "2026-03-04", "2026-03-06");
        reloj.ir("2026-03-16T13:00:00Z");
        assertThat(mia(ANA).at("/racha/comodines").asInt()).isEqualTo(1);
        reloj.ir("2026-03-16T17:30:00Z");
        JsonNode s = mia(ANA);
        assertThat(s.at("/racha/ultimoPaso").asText()).isEqualTo("COMODIN");
        assertThat(s.at("/racha/semanas").asInt()).isEqualTo(1);
        assertThat(s.get("ultimas").size()).isEqualTo(2);
    }

    @Test
    @DisplayName("una pausa con fecha atras devuelve el comodin")
    void pausaTardia() throws Exception {
        cumplir(ANA, "2026-03-02", "2026-03-04", "2026-03-06");
        reloj.ir("2026-03-16T18:00:00Z");
        assertThat(mia(ANA).at("/racha/comodines").asInt()).isZero();

        bien(ANA, "/v1/pausa/save", Map.of("desde", "2026-03-10", "hasta", "2026-03-20", "motivo", "viaje"));
        JsonNode s = mia(ANA);
        assertThat(s.at("/racha/comodines").asInt()).isEqualTo(1);
        assertThat(s.at("/pausa/hasta").asText()).isEqualTo("2026-03-20");

        bien(ANA, "/v1/pausa/terminar", null);
        assertThat(mia(ANA).get("pausa").isNull()).isTrue();
        assertThat(error(ANA, "/v1/pausa/terminar", null)).isEqualTo(102);
    }

    @Test
    @DisplayName("pausas: limites, la nueva reemplaza a la abierta y la futura se cancela")
    void pausas() throws Exception {
        assertThat(error(ANA, "/v1/pausa/save", Map.of("desde", "2026-02-10", "hasta", "2026-03-05"))).isEqualTo(120);
        assertThat(error(ANA, "/v1/pausa/save", Map.of("desde", "2026-03-05", "hasta", "2026-03-04"))).isEqualTo(120);
        assertThat(error(ANA, "/v1/pausa/save", Map.of("desde", "2026-03-05", "hasta", "2026-09-04"))).isEqualTo(120);
        bien(ANA, "/v1/pausa/save", Map.of("desde", "2026-03-05", "hasta", "2026-03-06"));
        bien(ANA, "/v1/pausa/save", Map.of("desde", "2026-03-07", "hasta", "2026-03-08"));
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM mwas_pausa", Integer.class)).isEqualTo(1);
        bien(ANA, "/v1/pausa/terminar", null);
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM mwas_pausa", Integer.class)).isZero();
    }

    @Test
    @DisplayName("cambiar los dias rige desde el lunes: bajarlos a mitad de semana no gana nada")
    void metaCongelada() throws Exception {
        mia(ANA);
        bien(ANA, "/v1/perfil/save", perfil("Ana", 2));
        assertThat(mia(ANA).at("/semana/meta").asInt()).isEqualTo(3);
        reloj.ir("2026-03-09T13:00:00Z");
        assertThat(mia(ANA).at("/semana/meta").asInt()).isEqualTo(2);
    }

    @Test
    @DisplayName("tras una lesion larga las dos primeras semanas son suaves")
    void regresoSuave() throws Exception {
        mia(ANA);
        bien(ANA, "/v1/pausa/save", Map.of("desde", "2026-03-02", "hasta", "2026-03-18", "motivo", "lesion"));
        reloj.ir("2026-03-23T13:00:00Z");
        assertThat(mia(ANA).at("/semana/meta").asInt()).isEqualTo(2);
        assertThat(mia(ANA).at("/semana/metaMinutos").asInt()).isEqualTo(30);
        reloj.ir("2026-03-30T13:00:00Z");
        assertThat(mia(ANA).at("/semana/meta").asInt()).isEqualTo(2);
        reloj.ir("2026-04-06T13:00:00Z");
        assertThat(mia(ANA).at("/semana/meta").asInt()).isEqualTo(3);
    }

    @Test
    @DisplayName("la meta elegida en Mis metas: subirla vale ya, bajarla espera al lunes")
    void metaElegida() throws Exception {
        mia(ANA);
        ObjectNode p = perfil("Ana", 3);
        ((ObjectNode) p.get("entreno")).putObject("metas").put("minutosSemana", 200);
        bien(ANA, "/v1/perfil/save", p);
        assertThat(mia(ANA).at("/semana/metaMinutos").asInt()).isEqualTo(200);
        ((ObjectNode) p.get("entreno").get("metas")).put("minutosSemana", 900);
        bien(ANA, "/v1/perfil/save", p);
        assertThat(mia(ANA).at("/semana/metaMinutos").asInt()).isEqualTo(420);
        ((ObjectNode) p.get("entreno").get("metas")).put("minutosSemana", 100);
        bien(ANA, "/v1/perfil/save", p);
        assertThat(mia(ANA).at("/semana/metaMinutos").asInt()).isEqualTo(420);
        reloj.ir("2026-03-09T13:00:00Z");
        assertThat(mia(ANA).at("/semana/metaMinutos").asInt()).isEqualTo(100);
    }

    @Test
    @DisplayName("cuenta el tiempo completo, el mismo que marca la caminadora")
    void tiempoDeLaCaminadora() throws Exception {
        mia(ANA);
        bien(ANA, "/v1/sesion/save", entreno("2026-03-02T10:00:00Z", 40).put("segundosActivos", 600).put("pasos", 4000));
        assertThat(mia(ANA).at("/semana/minutos").asInt()).isEqualTo(40);
    }

    @Test
    @DisplayName("quien entrena de mas ve subir su meta despacio, no dos lunes seguidos")
    void metaSube() throws Exception {
        for (String d : new String[] {"2026-03-02", "2026-03-04", "2026-03-09", "2026-03-11", "2026-03-16",
                "2026-03-18", "2026-03-23", "2026-03-25"}) {
            entrenar(ANA, d, 50);
        }
        reloj.ir("2026-03-30T13:00:00Z");
        assertThat(mia(ANA).at("/semana/metaMinutos").asInt()).isEqualTo(65);
        entrenar(ANA, "2026-03-30", 50);
        entrenar(ANA, "2026-04-01", 50);
        reloj.ir("2026-04-06T13:00:00Z");
        assertThat(mia(ANA).at("/semana/metaMinutos").asInt()).isEqualTo(65);
    }

    @Test
    @DisplayName("la tabla: cada quien contra su meta, empate compartido y nada privado a la vista")
    void tabla() throws Exception {
        cumplir(ANA, "2026-03-02", "2026-03-03", "2026-03-04");
        cumplir(BETO, "2026-03-02", "2026-03-04");
        JsonNode c = bien(ANA, "/v1/semana/casa", null);

        assertThat(c.at("/reto/meta").asInt()).isEqualTo(4);
        assertThat(c.at("/reto/avance").asInt()).isEqualTo(5);
        assertThat(c.at("/reto/logrado").asBoolean()).isTrue();
        assertThat(c.at("/tabla/0/lugar").asInt()).isEqualTo(1);
        assertThat(c.at("/tabla/1/lugar").asInt()).isEqualTo(1);
        assertThat(c.at("/tabla/0/yo").asBoolean()).isTrue();
        assertThat(c.toString()).doesNotContain("kcal", "peso", "pulso", "motivo", "minutos");
        assertThat(c.at("/tabla/0/racha").asInt()).as("los dias que entreno Ana").isEqualTo(3);
        assertThat(c.get("rachaCasa").asInt()).isEqualTo(1);
    }

    @Test
    @DisplayName("lo apuntado a mano vale para mi racha, no para la tabla")
    void manual() throws Exception {
        for (String d : new String[] {"2026-03-02", "2026-03-03"}) {
            reloj.ir(d + "T23:40:00Z");
            bien(BETO, "/v1/sesion/save", entreno(d + "T23:00:00Z", 20).put("manual", true));
        }
        assertThat(mia(BETO).at("/semana/cumplida").asBoolean()).isTrue();
        JsonNode c = bien(BETO, "/v1/semana/casa", null);
        assertThat(c.at("/reto/avance").asInt()).isZero();
        assertThat(c.at("/tabla/1/puntos").asInt()).isZero();
    }

    @Test
    @DisplayName("en pausa sale al final sin lugar; quien llega el jueves esta en su primera semana")
    void estados() throws Exception {
        bien(BETO, "/v1/pausa/save", Map.of("desde", "2026-03-02", "hasta", "2026-03-08"));
        reloj.ir("2026-03-05T18:00:00Z");
        bien(3, "/v1/perfil/save", perfil("Cami", 3));
        String codigo = bien(ANA, "/v1/perfil/mio", null).at("/casa/codigo").asText();
        bien(3, "/v1/casa/unirse", Map.of("codigo", codigo));

        JsonNode c = bien(ANA, "/v1/semana/casa", null);
        assertThat(c.get("reto").isNull()).as("con una sola persona activa no hay reto").isTrue();
        assertThat(c.get("tabla")).extracting(f -> f.get("estado").asText())
                .containsExactly("ACTIVA", "EN_PAUSA", "PRIMERA_SEMANA");
        assertThat(c.at("/tabla/0/lugar").isNull()).isTrue();
        assertThat(mia(3).at("/semana/meta").asInt()).isEqualTo(2);
    }

    @Test
    @DisplayName("quien sale de la tabla sigue en el reto")
    void fueraDeLaTabla() throws Exception {
        bien(BETO, "/v1/perfil/save", perfil("Beto", 2).put("enTabla", false));
        JsonNode c = bien(ANA, "/v1/semana/casa", null);
        assertThat(c.get("tabla").size()).isEqualTo(1);
        assertThat(c.at("/reto/meta").asInt()).isEqualTo(4);
    }

    @Test
    @DisplayName("la primera mirada de la semana desde dos pantallas a la vez no falla")
    void miradasALaVez() throws Exception {
        reloj.ir("2026-03-09T15:00:00Z");
        java.util.List<java.util.concurrent.Callable<JsonNode>> miradas = new java.util.ArrayList<>();
        for (int i = 0; i < 6; i++) miradas.add(() -> bien(ANA, "/v1/semana/mia", null));
        try (var hilos = new Hilos(6)) {
            for (var f : hilos.pool().invokeAll(miradas)) assertThat(f.get().at("/semana/meta").asInt()).isPositive();
        }
    }

    private record Hilos(java.util.concurrent.ExecutorService pool) implements AutoCloseable {
        Hilos(int n) {
            this(java.util.concurrent.Executors.newFixedThreadPool(n));
        }
        @Override
        public void close() {
            pool.shutdownNow();
        }
    }

    private int dias(long usuario) throws Exception {
        return mia(usuario).at("/rachaDias/dias").asInt();
    }

    @Test
    @DisplayName("racha por dias: suma el mismo dia que se entrena y los descansos no la rompen")
    void rachaPorDias() throws Exception {
        assertThat(dias(ANA)).isZero();
        cumplir(ANA, "2026-03-02");
        assertThat(dias(ANA)).isEqualTo(1);
        cumplir(ANA, "2026-03-04", "2026-03-06");
        assertThat(dias(ANA)).isEqualTo(3);
        reloj.ir("2026-03-09T18:00:00Z");
        assertThat(dias(ANA)).isEqualTo(3);
        reloj.ir("2026-03-16T13:00:00Z");
        assertThat(dias(ANA)).isEqualTo(3);
        reloj.ir("2026-03-16T18:00:00Z");
        JsonNode r = mia(ANA).get("rachaDias");
        assertThat(r.get("dias").asInt()).isZero();
        assertThat(r.get("mejor").asInt()).isEqualTo(3);
        assertThat(r.at("/actividad/2026-03-02/minutos").asInt()).isEqualTo(20);
        assertThat(r.at("/actividad/2026-03-02/parte").asInt()).isEqualTo(100);
    }

    @Test
    @DisplayName("protectores: los dan las medallas una sola vez, cubren los dias que faltan y a mano se pueden devolver")
    void protectores() throws Exception {
        assertThat(error(ANA, "/v1/semana/protector", null)).isEqualTo(120);
        cumplir(ANA, "2026-03-02", "2026-03-04", "2026-03-06");
        assertThat(error(ANA, "/v1/semana/medallas", Map.of("medallas", java.util.List.of("x'; DROP")))).isEqualTo(120);
        Map<String, Object> tres = Map.of("medallas", java.util.List.of("entrenos-1", "km-5", "racha-3", "km-5"));
        assertThat(bien(ANA, "/v1/semana/medallas", tres).asInt()).isEqualTo(3);
        assertThat(bien(ANA, "/v1/semana/medallas", tres).asInt()).isZero();
        assertThat(mia(ANA).at("/rachaDias/protectores").asInt()).isEqualTo(3);

        reloj.ir("2026-03-10T18:00:00Z");
        JsonNode r = bien(ANA, "/v1/semana/protector", null).get("rachaDias");
        assertThat(r.get("protectores").asInt()).isEqualTo(2);
        assertThat(r.get("hoyProtegido").asBoolean()).isTrue();
        assertThat(bien(ANA, "/v1/semana/protector", null).at("/rachaDias/protectores").asInt()).isEqualTo(2);
        assertThat(bien(ANA, "/v1/semana/protector/quitar", null).at("/rachaDias/protectores").asInt()).isEqualTo(3);

        /* Solo entreno un dia de tres: los otros dos los cubren dos protectores. */
        cumplir(ANA, "2026-03-10");
        reloj.ir("2026-03-16T18:00:00Z");
        r = mia(ANA).get("rachaDias");
        assertThat(r.get("dias").asInt()).isEqualTo(4);
        assertThat(r.get("protectores").asInt()).isEqualTo(1);
    }

    private void ponerMetas(Map<String, ?> metas) throws Exception {
        ObjectNode p = perfil("Ana", 3);
        ((ObjectNode) p.get("entreno")).set("metas", json.valueToTree(metas));
        bien(ANA, "/v1/perfil/save", p);
    }

    @Test
    @DisplayName("el dia cuenta al cerrar los anillos: sin metas propias hay unas de partida y se pueden cambiar")
    void anillos() throws Exception {
        JsonNode r = mia(ANA).get("rachaDias");
        assertThat(r.get("metasDePartida").asBoolean()).isTrue();
        assertThat(r.at("/metas/minutos").asInt()).isEqualTo(20);
        assertThat(r.at("/metas/km").isNull()).isTrue();

        entrenar(ANA, "2026-03-02", 12);
        r = mia(ANA).get("rachaDias");
        assertThat(r.get("hoyHecho").asBoolean()).isFalse();
        assertThat(r.get("dias").asInt()).isZero();
        assertThat(r.at("/actividad/2026-03-02/parte").asInt()).isBetween(1, 99);

        ponerMetas(Map.of("minutosDia", 10));
        r = mia(ANA).get("rachaDias");
        assertThat(r.get("metasDePartida").asBoolean()).isFalse();
        assertThat(r.get("hoyHecho").asBoolean()).isTrue();
        assertThat(r.get("dias").asInt()).isEqualTo(1);
    }

    @Test
    @DisplayName("subir las metas hoy no borra los dias que ya se cumplieron, ni bajarlas regala los que no")
    void metasConFecha() throws Exception {
        ponerMetas(Map.of("minutosDia", 20));
        cumplir(ANA, "2026-03-02");
        assertThat(dias(ANA)).isEqualTo(1);
        reloj.ir("2026-03-03T12:00:00Z");
        ponerMetas(Map.of("minutosDia", 40, "kmDia", 3));
        entrenar(ANA, "2026-03-03", 30);
        assertThat(dias(ANA)).isEqualTo(1);
        reloj.ir("2026-03-04T12:00:00Z");
        ponerMetas(Map.of("minutosDia", 10));
        assertThat(dias(ANA)).isEqualTo(1);
        entrenar(ANA, "2026-03-04", 10);
        assertThat(dias(ANA)).isEqualTo(2);
    }

    @Test
    @DisplayName("unas metas sin sentido se ignoran y quedan las de partida")
    void metasRaras() throws Exception {
        ponerMetas(Map.of("minutosDia", -5, "kcalDia", "mil", "pasosDia", 0, "kmDia", 1e9));
        JsonNode r = mia(ANA).get("rachaDias");
        assertThat(r.get("metasDePartida").asBoolean()).isTrue();
        assertThat(r.at("/metas/minutos").asInt()).isEqualTo(20);
    }
}
