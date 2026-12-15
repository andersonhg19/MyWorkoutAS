package com.myworkoutas.gateway;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Mono;

import java.util.concurrent.TimeoutException;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;

@DisplayName("Errores propios del gateway")
class ErroresDelGatewayTest {

    @Nested
    @DisplayName("BK-03: errores con el ResultDTO del contrato y cabeceras de seguridad")
    class Errores {

        private final ErroresDelGateway manejador = new ErroresDelGateway();

        private MockServerWebExchange manejar(Throwable error) {
            MockServerWebExchange ex = MockServerWebExchange.from(MockServerHttpRequest.get("/NOEXISTE/x").build());
            manejador.handle(ex, error).block();
            return ex;
        }

        @Test
        @DisplayName("404 de enrutado: ResultDTO sin timestamp/path/requestId, con nosniff, DENY, no-referrer y no-store")
        void noEncontrado() {
            MockServerWebExchange ex = manejar(new ResponseStatusException(HttpStatus.NOT_FOUND));

            assertThat(ex.getResponse().getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
            assertThat(ex.getResponse().getBodyAsString().block())
                    .isEqualTo("{\"correct\":false,\"message\":\"Recurso no encontrado\",\"errorCode\":404}");
            var h = ex.getResponse().getHeaders();
            assertThat(h.getContentType()).isEqualTo(MediaType.APPLICATION_JSON);
            assertThat(h.getFirst("X-Content-Type-Options")).isEqualTo("nosniff");
            assertThat(h.getFirst("X-Frame-Options")).isEqualTo("DENY");
            assertThat(h.getFirst("Referrer-Policy")).isEqualTo("no-referrer");
            assertThat(h.getCacheControl()).isEqualTo("no-store");
        }

        @Test
        @DisplayName("503 sin instancias, 504 por tiempo, 405, 400 y un error cualquiera = 500")
        void otrosCodigos() {
            assertThat(manejar(new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE)).getResponse()
                    .getBodyAsString().block()).contains("\"errorCode\":503").contains("no esta disponible");
            MockServerWebExchange tiempo = manejar(new TimeoutException("lento"));
            assertThat(tiempo.getResponse().getStatusCode()).isEqualTo(HttpStatus.GATEWAY_TIMEOUT);
            assertThat(tiempo.getResponse().getBodyAsString().block()).contains("\"errorCode\":504");
            assertThat(ErroresDelGateway.estado(new IllegalStateException("x", new TimeoutException())))
                    .isEqualTo(HttpStatus.GATEWAY_TIMEOUT);
            assertThat(ErroresDelGateway.cuerpo(HttpStatus.METHOD_NOT_ALLOWED)).contains("Metodo no permitido");
            assertThat(ErroresDelGateway.cuerpo(HttpStatus.BAD_REQUEST)).contains("Peticion no valida");
            MockServerWebExchange raro = manejar(new IllegalStateException("boom"));
            assertThat(raro.getResponse().getStatusCode()).isEqualTo(HttpStatus.INTERNAL_SERVER_ERROR);
            assertThat(raro.getResponse().getBodyAsString().block())
                    .isEqualTo("{\"correct\":false,\"message\":\"Error inesperado\",\"errorCode\":500}");
        }

        @Test
        @DisplayName("con la respuesta ya enviada no se reescribe: se propaga el error")
        void yaEnviada() {
            MockServerWebExchange ex = MockServerWebExchange.from(MockServerHttpRequest.get("/x").build());
            ex.getResponse().setComplete().block();
            IllegalStateException error = new IllegalStateException("tarde");
            AtomicReference<Throwable> visto = new AtomicReference<>();
            manejador.handle(ex, error).onErrorResume(e -> {
                visto.set(e);
                return Mono.empty();
            }).block();
            assertThat(visto.get()).isSameAs(error);
        }
    }
}
