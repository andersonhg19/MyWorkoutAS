package com.myworkoutas.auth;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@DisplayName("Los textos se leen sin sesion y solo un ADMIN los cambia")
class ElLenguajeSeEditaSinDesplegarTest {

    @Autowired private MockMvc web;

    private static final String NUEVO = "{\"clave\":\"menu.hoy\",\"idioma\":\"es\",\"texto\":\"Mi dia\"}";

    @Test
    @DisplayName("sin token: idiomas y textos; un idioma que no existe da 102")
    void lecturaPublica() throws Exception {
        web.perform(post("/v1/language/all")).andExpect(status().isOk())
                .andExpect(jsonPath("$.object.length()").value(2));
        web.perform(post("/v1/language/labels/en")).andExpect(jsonPath("$.object['menu.hoy']").value("Today"));
        web.perform(post("/v1/language/labels/xx")).andExpect(jsonPath("$.errorCode").value(102));
    }

    @Test
    @DisplayName("sin token 401 y sin rol 403 al escribir")
    void escribirEstaCerrado() throws Exception {
        web.perform(post("/v1/admin/language/save").contentType(MediaType.APPLICATION_JSON).content(NUEVO))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(authorities = "USER")
    void sinRol() throws Exception {
        web.perform(post("/v1/admin/language/save").contentType(MediaType.APPLICATION_JSON).content(NUEVO))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(authorities = "ADMIN")
    @DisplayName("un cambio se ve al instante aunque los textos esten en memoria")
    void cambiarSeVe() throws Exception {
        web.perform(post("/v1/language/labels/es")).andExpect(jsonPath("$.object['menu.hoy']").doesNotExist());
        for (String texto : new String[] {"Mi dia", "Mi jornada"}) {
            web.perform(post("/v1/admin/language/save").contentType(MediaType.APPLICATION_JSON)
                    .content(NUEVO.replace("Mi dia", texto))).andExpect(jsonPath("$.correct").value(true));
            web.perform(post("/v1/language/labels/es")).andExpect(jsonPath("$.object['menu.hoy']").value(texto));
        }
        web.perform(post("/v1/admin/language/save").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"clave\":\"nueva.clave\",\"idioma\":\"xx\",\"texto\":\"a\"}"))
                .andExpect(jsonPath("$.errorCode").value(102));
        web.perform(post("/v1/admin/language/save").contentType(MediaType.APPLICATION_JSON)
                .content("{\"clave\":\"CON espacio\",\"idioma\":\"es\",\"texto\":\"a\"}"))
                .andExpect(jsonPath("$.correct").value(false));
    }
}
