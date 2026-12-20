package com.myworkoutas.entreno.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

import java.net.http.HttpClient;
import java.time.Duration;

@Configuration
public class RestClientConfig {

    /**
     * RestClient hacia auth-service para comprobar que una sesion sigue
     * vigente (QA SE-02). Timeouts cortos: va en el camino de cada peticion
     * (con cache) y, si auth no contesta pronto, se deja pasar con la firma.
     */
    @Bean
    public RestClient clienteDeAuth(@Value("${mwas.auth-url:http://auth-service:8962}") String url,
                                    @Value("${mwas.sesion.timeout-ms:2000}") int timeout) {
        /* Validacion web 0.4.0 (V-NUEVO-2): con HttpURLConnection (SimpleClientHttpRequestFactory) el
           cuerpo de un 401 se pierde, y hace falta para distinguir una revocacion del 401 «sin sesion»
           de auth y para dejarlo en el log. El HttpClient del JDK si lo entrega. HTTP/1.1: sin el
           intento de h2c contra Tomcat. */
        HttpClient http = HttpClient.newBuilder().version(HttpClient.Version.HTTP_1_1)
                .connectTimeout(Duration.ofMillis(timeout)).build();
        JdkClientHttpRequestFactory fabrica = new JdkClientHttpRequestFactory(http);
        fabrica.setReadTimeout(timeout);
        return RestClient.builder().baseUrl(url).requestFactory(fabrica).build();
    }

    /** Borrar la cuenta: espera mas que la vigencia, porque cortar a medias dejaria dudas de si se borro. */
    @Bean
    public RestClient clienteDeCuentas(@Value("${mwas.auth-url:http://auth-service:8962}") String url) {
        return clienteDeAuth(url, 15_000);
    }

    /** ntfy: tiempos cortos, porque el aviso del reloj solo sirve si llega ya. */
    @Bean
    public RestClient clienteDeAvisos(@Value("${mwas.avisos.url}") String url) {
        SimpleClientHttpRequestFactory fabrica = new SimpleClientHttpRequestFactory();
        fabrica.setConnectTimeout(3000);
        fabrica.setReadTimeout(5000);
        return RestClient.builder().baseUrl(url).requestFactory(fabrica).build();
    }
}
