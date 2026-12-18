package com.myworkoutas.entreno.perfil;

import com.fasterxml.jackson.databind.JsonNode;
import com.myworkoutas.entreno.enums.Message.Msj;
import com.myworkoutas.entreno.exception.ValidationException;
import com.myworkoutas.entreno.util.Azar;
import com.myworkoutas.entreno.util.CodigoError;
import com.myworkoutas.entreno.util.LimitadorPorUsuario;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.math.BigDecimal;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class PerfilService {

    static final int MAX_PERSONAS = 10;
    private static final int MAX_JSON = 16_000;

    private final PerfilRepository perfiles;
    private final HogarRepository hogares;
    private final Clock reloj;
    /** El codigo de la casa es corto: sin freno se podria adivinar probando. */
    private final LimitadorPorUsuario intentos;

    public PerfilService(PerfilRepository perfiles, HogarRepository hogares, Clock reloj) {
        this.perfiles = perfiles;
        this.hogares = hogares;
        this.reloj = reloj;
        this.intentos = new LimitadorPorUsuario(10, Duration.ofHours(1), reloj);
    }

    /** null = la persona aun no ha contado nada de si misma (la web le hace las preguntas). */
    @Transactional(readOnly = true)
    public PerfilDTO mio(Long usuario) {
        return perfiles.findById(usuario).map(PerfilDTO::de).orElse(null);
    }

    @Transactional
    public PerfilDTO guardar(Long usuario, PerfilDTO d) {
        exigirCorto(d.entreno());
        Instant ahora = reloj.instant();
        Perfil p = perfiles.findById(usuario).orElseGet(() -> Perfil.builder().usuarioId(usuario)
                .llegada(LocalDate.ofInstant(ahora, Hogar.ZONA_POR_DEFECTO)).creation(ahora).build());
        p.setNombre(d.nombre().trim());
        p.setNacimiento(d.nacimiento());
        p.setSexo(d.sexo());
        p.setPesoKg(d.pesoKg());
        p.setAlturaCm(d.alturaCm());
        p.setVelMax(d.velMax());
        p.setInclMax(d.inclMax());
        p.setDiasSemana(d.diasSemana());
        p.setEnTabla(d.enTabla());
        p.setEntreno(d.entreno());
        p.setLastUpdate(ahora);
        return PerfilDTO.de(perfiles.save(p));
    }

    @Transactional
    public PerfilDTO guardarPlan(Long usuario, JsonNode plan) {
        exigirCorto(plan);
        Perfil p = exigir(usuario);
        p.setPlan(plan.isEmpty() ? null : plan);
        p.setLastUpdate(reloj.instant());
        return PerfilDTO.de(p);
    }

    @Transactional
    public CasaDTO crearCasa(Long usuario, CasaNuevaDTO d) {
        Perfil p = exigirSinCasa(usuario);
        Hogar h = hogares.save(Hogar.builder().id(UUID.randomUUID()).nombre(d.nombre().trim())
                .zona(Hogar.ZONA_POR_DEFECTO.getId()).codigo(Azar.codigo(8)).creation(reloj.instant()).build());
        p.setHogar(h);
        return CasaDTO.de(h);
    }

    @Transactional
    public CasaDTO unirse(Long usuario, String codigo) {
        Perfil p = exigirSinCasa(usuario);
        if (!intentos.consumir(usuario, 1)) {
            throw new ValidationException(Msj.demasiadosIntentos, CodigoError.DEMASIADAS_PETICIONES);
        }
        Hogar h = hogares.findByCodigo(codigo.trim().toUpperCase(Locale.ROOT))
                .orElseThrow(() -> new ValidationException(Msj.casaNoEncontrada, CodigoError.NO_ENCONTRADO));
        if (perfiles.countByHogarId(h.getId()) >= MAX_PERSONAS) {
            throw new ValidationException(Msj.casaLlena, CodigoError.DATO_INVALIDO);
        }
        p.setHogar(h);
        return CasaDTO.de(h);
    }

    /** El historial sigue siendo de la persona. La casa que queda vacia se borra. */
    @Transactional
    public boolean salir(Long usuario) {
        Perfil p = exigirConCasa(usuario);
        Hogar h = p.getHogar();
        p.setHogar(null);
        perfiles.flush();
        if (perfiles.countByHogarId(h.getId()) == 0) hogares.delete(h);
        return true;
    }

    /** Codigo nuevo: el que se compartio de mas deja de servir. */
    @Transactional
    public CasaDTO codigoNuevo(Long usuario) {
        Hogar h = exigirConCasa(usuario).getHogar();
        h.setCodigo(Azar.codigo(8));
        return CasaDTO.de(h);
    }

    /** El peso mas reciente de "Mi cuerpo" manda: los planes y las calorias se recalculan con el. */
    @Transactional
    public void cambiarPeso(Long usuario, BigDecimal pesoKg) {
        Perfil p = exigir(usuario);
        p.setPesoKg(pesoKg);
        perfiles.save(p);
    }

    @Transactional(readOnly = true)
    public Perfil exigir(Long usuario) {
        return perfiles.findById(usuario)
                .orElseThrow(() -> new ValidationException(Msj.perfilIncompleto, CodigoError.NO_ENCONTRADO));
    }

    @Transactional(readOnly = true)
    public List<Perfil> deLaCasa(Perfil p) {
        return p.getHogar() == null ? List.of(p) : perfiles.findByHogarIdOrderByNombreAsc(p.getHogar().getId());
    }

    private Perfil exigirSinCasa(Long usuario) {
        Perfil p = exigir(usuario);
        if (p.getHogar() != null) throw new ValidationException(Msj.yaTienesCasa, CodigoError.DUPLICADO);
        return p;
    }

    private Perfil exigirConCasa(Long usuario) {
        Perfil p = exigir(usuario);
        if (p.getHogar() == null) throw new ValidationException(Msj.sinCasa, CodigoError.NO_ENCONTRADO);
        return p;
    }

    private static void exigirCorto(JsonNode n) {
        if (!n.isObject() || n.toString().length() > MAX_JSON) {
            throw new ValidationException(Msj.cuerpoInvalido, CodigoError.DATO_INVALIDO);
        }
    }
}
