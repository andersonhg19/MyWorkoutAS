package com.myworkoutas.gateway;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.cloud.gateway.config.GlobalCorsProperties;
import org.springframework.cloud.gateway.config.GatewayProperties;
import org.springframework.cloud.gateway.filter.FilterDefinition;
import org.springframework.test.context.TestPropertySource;
import org.springframework.web.cors.CorsConfiguration;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/** Vigila la forma de application.yml: un bloque mal sangrado deja a la web sin CORS o sin rutas. */
@SpringBootTest
@TestPropertySource(properties = {
        "CORS_ALLOWED_ORIGINS=https://web.ejemplo:7060,http://localhost:4100",
        "eureka.client.enabled=false"
})
@DisplayName("La configuracion del gateway es la esperada")
class LaConfiguracionDelGatewayEsLaEsperadaTest {

    @Autowired
    private GlobalCorsProperties cors;

    @Autowired
    private GatewayProperties gateway;

    @Autowired
    private org.springframework.cloud.gateway.config.HttpClientProperties cliente;

    @Test
    @DisplayName("BK-05: el tope de espera es de 30 segundos")
    void topeGeneral() {
        assertThat(cliente.getResponseTimeout()).isEqualTo(java.time.Duration.ofSeconds(30));
        assertThat(cliente.getConnectTimeout()).isEqualTo(10_000);
    }

    @Test
    @DisplayName("ninguna peticion pasa de 3 MB")
    void topeDeCuerpo() {
        assertThat(gateway.getDefaultFilters())
                .anySatisfy(f -> {
                    assertThat(f.getName()).isEqualTo("RequestSize");
                    assertThat(f.getArgs()).containsValue("3MB");
                });
    }

    @Nested
    @DisplayName("CORS (RG-01)")
    class Cors {

        @Test
        @DisplayName("la lista de origenes viene de CORS_ALLOWED_ORIGINS y nunca es comodin")
        void origenesExplicitos() {
            CorsConfiguration conf = cors.getCorsConfigurations().get("/**");

            assertThat(conf).as("globalcors debe estar bajo spring.cloud.gateway.server.webflux").isNotNull();
            assertThat(conf.getAllowedOrigins())
                    .containsExactly("https://web.ejemplo:7060", "http://localhost:4100");
            assertThat(conf.getAllowCredentials()).isTrue();
            assertThat(conf.getExposedHeaders()).contains("X-Request-Id");
        }
    }

    @Test
    @DisplayName("idiomas y administracion tienen su propia puerta hacia auth-service")
    void puertasPropias() {
        assertThat(gateway.getRoutes()).extracting(r -> r.getId() + " " + r.getUri())
                .containsExactly("language lb://AUTH-SERVICE", "administration lb://AUTH-SERVICE");
    }

    @Nested
    @DisplayName("Reintentos (RG-02)")
    class Reintentos {

        @Test
        @DisplayName("no hay filtro Retry global: guardaria en memoria el cuerpo de cada subida")
        void sinRetryGlobal() {
            List<FilterDefinition> filtros = gateway.getDefaultFilters();

            assertThat(filtros).noneMatch(f -> "Retry".equals(f.getName()));
            assertThat(gateway.getRoutes()).allSatisfy(ruta ->
                    assertThat(ruta.getFilters()).noneMatch(f -> "Retry".equals(f.getName())));
        }
    }
}
