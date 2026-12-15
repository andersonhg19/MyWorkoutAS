package com.myworkoutas.auth.language;

import com.myworkoutas.auth.dto.output.ResultDTO;
import com.myworkoutas.auth.enums.Message;
import com.myworkoutas.auth.util.Mensajes;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/** Las etiquetas se leen en cada arranque de la web y casi nunca cambian: quedan en memoria hasta que se edita una. */
@Service
public class IdiomasService {

    private static final int NO_ENCONTRADO = 102;

    private final IdiomasRepository idiomas;
    private final Mensajes mensajes;
    private final Map<String, Map<String, String>> cache = new ConcurrentHashMap<>();

    public IdiomasService(IdiomasRepository idiomas, Mensajes mensajes) {
        this.idiomas = idiomas;
        this.mensajes = mensajes;
    }

    @Transactional(readOnly = true)
    public ResultDTO activos() {
        return new ResultDTO(idiomas.idiomasActivos());
    }

    @Transactional(readOnly = true)
    public ResultDTO etiquetas(String idioma) {
        Map<String, String> guardadas = cache.get(idioma);
        if (guardadas != null) return new ResultDTO(guardadas);
        if (!idiomas.existeIdioma(idioma)) return noExiste();
        Map<String, String> textos = idiomas.etiquetas(idioma);
        cache.put(idioma, textos);
        return new ResultDTO(textos);
    }

    @Transactional
    public ResultDTO guardar(EtiquetaSaveDTO dto) {
        if (!idiomas.existeIdioma(dto.idioma())) return noExiste();
        idiomas.guardar(dto.clave(), dto.idioma(), dto.texto().trim());
        cache.remove(dto.idioma());
        return new ResultDTO(dto);
    }

    private ResultDTO noExiste() {
        return new ResultDTO(false, mensajes.texto(Message.Msj.idiomaNoExiste), NO_ENCONTRADO);
    }
}
