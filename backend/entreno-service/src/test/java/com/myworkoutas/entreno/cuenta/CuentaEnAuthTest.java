package com.myworkoutas.entreno.cuenta;

import com.myworkoutas.entreno.exception.ValidationException;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.web.client.RestClient;

import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@DisplayName("Pedirle a auth-service que borre la cuenta")
class CuentaEnAuthTest {

    @Test
    void pideConElTokenYLaClave() throws Exception {
        AtomicReference<String> visto = new AtomicReference<>();
        HttpServer auth = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        auth.createContext("/myworkoutas/v1/auth/borrar-cuenta", x -> {
            visto.set(x.getRequestHeaders().getFirst("Authorization")
                    + new String(x.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
            byte[] r = "{\"correct\":false,\"message\":\"no\",\"errorCode\":101,\"object\":null}".getBytes(StandardCharsets.UTF_8);
            x.getResponseHeaders().add("Content-Type", "application/json");
            x.sendResponseHeaders(200, r.length);
            x.getResponseBody().write(r);
            x.close();
        });
        auth.start();
        CuentaEnAuth cuenta = new CuentaEnAuth(RestClient.create("http://127.0.0.1:" + auth.getAddress().getPort()));
        try {
            var r = cuenta.borrar("Bearer t", "c");
            assertThat(r.isCorrect()).isFalse();
            assertThat(r.getErrorCode()).isEqualTo(101);
            assertThat(visto.get()).isEqualTo("Bearer t{\"clave\":\"c\"}");
        } finally {
            auth.stop(0);
        }
        assertThatThrownBy(() -> cuenta.borrar("Bearer t", "c")).isInstanceOf(ValidationException.class);
    }
}
