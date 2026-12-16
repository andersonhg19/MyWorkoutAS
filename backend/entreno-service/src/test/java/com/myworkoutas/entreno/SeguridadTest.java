package com.myworkoutas.entreno;

import com.auth0.jwt.JWT;
import com.auth0.jwt.algorithms.Algorithm;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Date;
import java.util.List;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

@DisplayName("Toda ruta exige sesion (menos la del Atajo) y nadie manda el usuario en el cuerpo")
class SeguridadTest extends PostgresDeVerdad {

    @Autowired
    @Qualifier("requestMappingHandlerMapping")
    private RequestMappingHandlerMapping rutas;

    private int estado(String ruta, String token) throws Exception {
        var req = post("/myworkoutas" + ruta).contextPath("/myworkoutas");
        if (token != null) req.header("Authorization", "Bearer " + token);
        return mvc.perform(req).andReturn().getResponse().getStatus();
    }

    @Test
    @DisplayName("cada ruta de la API responde 401 sin token, y todas son POST (menos inicio y fin del reloj)")
    void todasCerradas() throws Exception {
        List<String> api = rutas.getHandlerMethods().keySet().stream()
                .filter(i -> i.getPatternValues().stream().anyMatch(p -> p.startsWith("/v1/")))
                .peek(i -> assertThat(i.getMethodsCondition().getMethods().toString())
                        .as(i.getPatternValues().toString())
                        .isEqualTo(i.getPatternValues().stream().anyMatch(p -> p.matches("/v1/atajo/\\{token}/(inicio|fin)"))
                                ? "[GET, POST]" : "[POST]"))
                .flatMap(i -> i.getPatternValues().stream()).toList();
        assertThat(api).hasSizeGreaterThan(20);
        for (String ruta : api) {
            if (ruta.startsWith("/v1/atajo/")) continue;
            assertThat(estado(ruta.replaceAll("\\{\\w+}", "x"), null)).as(ruta).isEqualTo(401);
        }
    }

    @Test
    @DisplayName("token con otra firma, caducado o sin usuario: 401")
    void tokensMalos() throws Exception {
        Date luego = new Date(System.currentTimeMillis() + 60_000);
        assertThat(estado("/v1/perfil/mio", JWT.create().withClaim("userId", 1L).withExpiresAt(luego)
                .sign(Algorithm.HMAC256("otro")))).isEqualTo(401);
        assertThat(estado("/v1/perfil/mio", JWT.create().withClaim("userId", 1L).withExpiresAt(new Date(0))
                .sign(Algorithm.HMAC256(SECRETO)))).isEqualTo(401);
        assertThat(estado("/v1/perfil/mio", JWT.create().withExpiresAt(luego).sign(Algorithm.HMAC256(SECRETO))))
                .isEqualTo(401);
        assertThat(estado("/v1/perfil/mio", "basura")).isEqualTo(401);
        assertThat(estado("/v1/perfil/mio", token(ANA))).isEqualTo(200);
    }

    @Test
    @DisplayName("una ruta que no existe es 404 y un GET es 405, con el contrato de la casa")
    void rutasRaras() throws Exception {
        assertThat(estado("/v1/nada", token(ANA))).isEqualTo(404);
        assertThat(estado("/v1/perfil/../nada", token(ANA))).isEqualTo(400);
        assertThat(mvc.perform(get("/myworkoutas/v1/perfil/mio").contextPath("/myworkoutas")
                .header("Authorization", "Bearer " + token(ANA))).andReturn().getResponse().getStatus()).isEqualTo(405);
        assertThat(error(ANA, "/v1/sesion/save", "{\"muestras\":5}")).isEqualTo(120);
    }

    @Test
    @DisplayName("ningun DTO de entrada lleva usuario")
    void sinUsuarioEnElCuerpo() throws Exception {
        try (Stream<Path> f = Files.walk(Path.of("src/main/java"))) {
            List<Path> dtos = f.filter(p -> p.toString().endsWith("DTO.java")).toList();
            assertThat(dtos).hasSizeGreaterThan(8);
            for (Path p : dtos) assertThat(Files.readString(p)).as(p.toString()).doesNotContainIgnoringCase("usuarioId", "userId");
        }
    }
}
