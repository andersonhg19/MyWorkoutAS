package com.myworkoutas.entreno.aviso;

import com.myworkoutas.entreno.enums.Message.Msj;
import com.myworkoutas.entreno.exception.ValidationException;
import com.myworkoutas.entreno.sesion.Latido;
import com.myworkoutas.entreno.sesion.SesionService;
import com.myworkoutas.entreno.util.Azar;
import com.myworkoutas.entreno.util.CodigoError;
import com.myworkoutas.entreno.util.LimitadorPorUsuario;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/**
 * El reloj de cada persona (documentación/reloj-automatico.md): al empezar en la tablet sale un aviso privado a SU
 * telefono, y el Atajo instalado alli pone a grabar el reloj y avisa de vuelta.
 */
@Service
public class CanalService {

    private static final String RUTA_ATAJO = "/ENTRENO-SERVICE/myworkoutas/v1/atajo/";
    private static final int MAX_LATIDOS = 5_000;

    private final CanalRepository canales;
    private final Cartero cartero;
    private final SesionService sesiones;
    private final Clock reloj;
    private final String urlPublica;
    private final String atajoUrl;
    private final LimitadorPorUsuario freno;

    public CanalService(CanalRepository canales, Cartero cartero, SesionService sesiones, Clock reloj,
                        @Value("${mwas.url-publica}") String urlPublica,
                        @Value("${mwas.atajo-url:}") String atajoUrl) {
        this.canales = canales;
        this.cartero = cartero;
        this.sesiones = sesiones;
        this.reloj = reloj;
        this.urlPublica = urlPublica;
        this.atajoUrl = atajoUrl.isBlank() ? null : atajoUrl;
        this.freno = new LimitadorPorUsuario(30, Duration.ofHours(1), reloj);
    }

    @Transactional(readOnly = true)
    public EstadoRelojDTO estado(Long usuario) {
        return canales.findById(usuario).map(c -> dto(c, null))
                .orElse(new EstadoRelojDTO(false, null, null, atajoUrl, null, null, null));
    }

    /** Renovar cambia el tema y el enlace: el telefono anterior deja de recibir. */
    @Transactional
    public EstadoRelojDTO vincular(Long usuario) {
        String token = Azar.secreto();
        Canal c = canales.save(Canal.builder().usuarioId(usuario).tema("mwas-" + Azar.secreto())
                .tokenHash(Azar.sha256(token)).creation(reloj.instant()).build());
        return dto(c, urlPublica + RUTA_ATAJO + token);
    }

    @Transactional
    public boolean desvincular(Long usuario) {
        canales.deleteById(usuario);
        return true;
    }

    /** Sin reloj vinculado no es un error: se entrena igual. */
    @Transactional
    public boolean empezar(Long usuario, String tipo) {
        Canal c = canales.findById(usuario).orElse(null);
        if (c == null) return false;
        if (!freno.consumir(usuario, 1)) {
            throw new ValidationException(Msj.demasiadosIntentos, CodigoError.DEMASIADAS_PETICIONES);
        }
        boolean correr = "correr".equals(tipo);
        boolean salio = cartero.enviar(c.getTema(), "Empieza tu entreno",
                correr ? "MWAS-CORRER" : "MWAS-CAMINAR", 5);
        if (salio) c.setUltimoAviso(reloj.instant());
        return salio;
    }

    @Transactional
    public boolean arranco(String token) {
        Optional<Canal> c = canales.findByTokenHash(Azar.sha256(token));
        c.ifPresent(x -> x.setUltimoArranque(reloj.instant()));
        return c.isPresent();
    }

    @Transactional
    public boolean termino(String token) {
        Optional<Canal> c = canales.findByTokenHash(Azar.sha256(token));
        c.ifPresent(x -> x.setUltimoFin(reloj.instant()));
        return c.isPresent();
    }

    /** Una linea por latido: "2026-03-02T08:10:00-05:00,112". Las lineas raras se saltan. */
    @Transactional
    public boolean pulso(String token, String texto) {
        Canal c = canales.findByTokenHash(Azar.sha256(token)).orElse(null);
        return c != null && sesiones.ponerPulso(c.getUsuarioId(), leer(texto));
    }

    static List<Latido> leer(String texto) {
        List<Latido> latidos = new ArrayList<>();
        for (String linea : texto.split("\\R", MAX_LATIDOS + 1)) {
            int coma = linea.indexOf(',');
            if (coma < 0 || latidos.size() >= MAX_LATIDOS) continue;
            try {
                int pulso = (int) Math.round(Double.parseDouble(linea.substring(coma + 1).trim()));
                if (pulso < 30 || pulso > 230) continue;
                latidos.add(new Latido(OffsetDateTime.parse(linea.substring(0, coma).trim()).toInstant(), pulso));
            } catch (NumberFormatException | DateTimeParseException rara) {
                /* El Atajo puede mandar un encabezado o una linea cortada. */
            }
        }
        return latidos;
    }

    private EstadoRelojDTO dto(Canal c, String enlace) {
        return new EstadoRelojDTO(true, c.getTema(), enlace, atajoUrl, c.getUltimoAviso(), c.getUltimoArranque(),
                c.getUltimoFin());
    }
}
