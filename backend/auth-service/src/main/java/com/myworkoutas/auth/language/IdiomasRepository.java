package com.myworkoutas.auth.language;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Tres tablas de lectura sencilla: SQL directo, sin entidades que no aportarian nada. */
@Repository
public class IdiomasRepository {

    private final JdbcClient jdbc;

    public IdiomasRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public List<IdiomaDTO> idiomasActivos() {
        return jdbc.sql("SELECT codigo, nombre FROM mwas_lan_idioma WHERE active = TRUE ORDER BY nombre")
                .query(IdiomaDTO.class).list();
    }

    public boolean existeIdioma(String codigo) {
        return jdbc.sql("SELECT COUNT(*) FROM mwas_lan_idioma WHERE codigo = :codigo AND active = TRUE")
                .param("codigo", codigo).query(Long.class).single() > 0;
    }

    public Map<String, String> etiquetas(String idioma) {
        Map<String, String> textos = new LinkedHashMap<>();
        jdbc.sql("SELECT c.clave, e.texto FROM mwas_lan_etiqueta e JOIN mwas_lan_clave c ON c.id = e.clave_id "
                        + "WHERE e.idioma = :idioma ORDER BY c.clave")
                .param("idioma", idioma)
                .query((fila, n) -> textos.put(fila.getString(1), fila.getString(2))).list();
        return textos;
    }

    public void guardar(String clave, String idioma, String texto) {
        Long id = idDeClave(clave);
        if (id == null) {
            jdbc.sql("INSERT INTO mwas_lan_clave (clave) VALUES (:clave)").param("clave", clave).update();
            id = idDeClave(clave);
        }
        int cambiadas = jdbc.sql("UPDATE mwas_lan_etiqueta SET texto = :texto, updated_at = CURRENT_TIMESTAMP "
                        + "WHERE clave_id = :id AND idioma = :idioma")
                .param("texto", texto).param("id", id).param("idioma", idioma).update();
        if (cambiadas == 0) {
            jdbc.sql("INSERT INTO mwas_lan_etiqueta (clave_id, idioma, texto, updated_at) "
                            + "VALUES (:id, :idioma, :texto, CURRENT_TIMESTAMP)")
                    .param("id", id).param("idioma", idioma).param("texto", texto).update();
        }
    }

    private Long idDeClave(String clave) {
        return jdbc.sql("SELECT id FROM mwas_lan_clave WHERE clave = :clave").param("clave", clave)
                .query(Long.class).optional().orElse(null);
    }
}
