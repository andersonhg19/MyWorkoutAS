package com.myworkoutas.entreno.aviso;

import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.web.client.RestClient;

import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;

@DisplayName("El cartero habla el formato JSON de ntfy y nunca revienta")
class CarteroTest {

    @Test
    void envia() throws Exception {
        AtomicReference<String> cuerpo = new AtomicReference<>();
        HttpServer ntfy = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        ntfy.createContext("/", x -> {
            cuerpo.set(new String(x.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
            x.sendResponseHeaders(200, -1);
            x.close();
        });
        ntfy.start();
        RestClient cliente = RestClient.create("http://127.0.0.1:" + ntfy.getAddress().getPort());
        try {
            assertThat(new Cartero(cliente, true).enviar("tema", "Titulo", "Mensaje", 5)).isTrue();
            assertThat(cuerpo.get()).contains("\"topic\":\"tema\"", "\"priority\":5", "\"message\":\"Mensaje\"");
            assertThat(new Cartero(cliente, false).enviar("tema", "T", "M", 5)).isFalse();
        } finally {
            ntfy.stop(0);
        }
        assertThat(new Cartero(cliente, true).enviar("tema", "T", "M", 5)).isFalse();
    }
}
