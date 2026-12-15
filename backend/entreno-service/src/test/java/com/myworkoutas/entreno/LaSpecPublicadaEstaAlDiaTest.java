package com.myworkoutas.entreno;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

/** Se regenera con {@code mvn -pl entreno-service test -Dtest=LaSpecPublicadaEstaAlDiaTest -Dactualizar.spec=true}. */
@DisplayName("La especificacion OpenAPI commiteada coincide con la que genera el codigo")
class LaSpecPublicadaEstaAlDiaTest extends PostgresDeVerdad {

    private static final Path PUBLICADA = Path.of("../../documentación/api/entreno-service.json");

    @Test
    void coincide() throws Exception {
        String cuerpo = mvc.perform(get("/myworkoutas/v3/api-docs").contextPath("/myworkoutas"))
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        JsonNode spec = json.readTree(cuerpo);
        assertThat(spec.path("paths").size()).isGreaterThan(20);
        ((ObjectNode) spec).remove("servers");
        /* springdoc no garantiza el orden: se ordenan las claves para que el archivo no cambie solo. */
        ObjectMapper orden = new ObjectMapper().configure(SerializationFeature.ORDER_MAP_ENTRIES_BY_KEYS, true);
        String generada = orden.writerWithDefaultPrettyPrinter()
                .writeValueAsString(orden.treeToValue(spec, Object.class)).replace("\r\n", "\n") + "\n";
        if (Boolean.getBoolean("actualizar.spec")) {
            Files.writeString(PUBLICADA, generada);
            return;
        }
        assertThat(Files.readString(PUBLICADA)).as("regenerala con -Dactualizar.spec=true").isEqualTo(generada);
    }
}
