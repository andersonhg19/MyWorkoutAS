package com.myworkoutas.entreno.cuenta;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.myworkoutas.entreno.dto.ResultDTO;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.interceptor.TransactionAspectSupport;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Los datos son de la persona: se los lleva o los borra cuando quiera.
 * CuentaTest comprueba que aqui estan TODAS las tablas con usuario_id: una tabla nueva no se puede olvidar.
 */
@Service
public class CuentaService {

    /** Nombre en el archivo -> tabla. Constantes del codigo: nada de lo que llega de fuera entra en el SQL. */
    static final Map<String, String> TABLAS = new LinkedHashMap<>();
    static {
        TABLAS.put("perfil", "mwas_perfil");
        TABLAS.put("entrenos", "mwas_sesion");
        TABLAS.put("metas", "mwas_meta");
        TABLAS.put("metasDelDia", "mwas_meta_dia");
        TABLAS.put("medallas", "mwas_medalla");
        TABLAS.put("protectores", "mwas_protector");
        TABLAS.put("pausas", "mwas_pausa");
        TABLAS.put("medidas", "mwas_medida");
        TABLAS.put("fotos", "mwas_foto");
        TABLAS.put("ayunos", "mwas_ayuno");
        TABLAS.put("comidas", "mwas_comida");
        TABLAS.put("horarioDeAyuno", "mwas_horario_ayuno");
        TABLAS.put("ciclo", "mwas_ciclo");
        TABLAS.put("recordatorio", "mwas_recordatorio");
        TABLAS.put("reloj", "mwas_canal");
    }

    private final JdbcTemplate jdbc;
    private final ObjectMapper json;
    private final CuentaEnAuth auth;

    public CuentaService(JdbcTemplate jdbc, ObjectMapper json, CuentaEnAuth auth) {
        this.jdbc = jdbc;
        this.json = json;
        this.auth = auth;
    }

    /** Todo lo guardado, menos la imagen de cada foto (la web las pide una a una) y las llaves del reloj. */
    @Transactional(readOnly = true)
    public Map<String, List<JsonNode>> exportar(Long usuario) {
        Map<String, List<JsonNode>> todo = new LinkedHashMap<>();
        TABLAS.forEach((nombre, tabla) -> todo.put(nombre, jdbc.query(
                "SELECT (to_jsonb(t) - '{usuario_id,hogar_id,datos,token_hash,tema}'::text[])::text FROM "
                        + sinImagen(tabla) + " t WHERE usuario_id = ?",
                (fila, n) -> leer(fila.getString(1)), usuario)));
        return todo;
    }

    /**
     * Borra los datos y, al final, la cuenta. Todo o nada: si auth-service dice que no (clave equivocada) o no
     * responde, la transaccion se deshace y no se pierde nada.
     */
    @Transactional
    public ResultDTO borrar(Long usuario, String autorizacion, String clave) {
        List<String> casa = jdbc.queryForList(
                "SELECT hogar_id::text FROM mwas_perfil WHERE usuario_id = ? AND hogar_id IS NOT NULL",
                String.class, usuario);
        TABLAS.values().forEach(tabla -> jdbc.update("DELETE FROM " + tabla + " WHERE usuario_id = ?", usuario));
        casa.forEach(id -> jdbc.update("DELETE FROM mwas_hogar h WHERE id = ?::uuid "
                + "AND NOT EXISTS (SELECT 1 FROM mwas_perfil p WHERE p.hogar_id = h.id)", id));
        ResultDTO r = auth.borrar(autorizacion, clave);
        if (!r.isCorrect()) TransactionAspectSupport.currentTransactionStatus().setRollbackOnly();
        return r;
    }

    /** Sin traer los bytes de las fotos a memoria solo para quitarlos. */
    private static String sinImagen(String tabla) {
        return "mwas_foto".equals(tabla)
                ? "(SELECT id, usuario_id, fecha, pose, tipo, creation FROM mwas_foto)" : tabla;
    }

    private JsonNode leer(String texto) {
        try {
            return json.readTree(texto);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
    }
}
