package com.myworkoutas.entreno.cuerpo;

import com.myworkoutas.entreno.enums.Message.Msj;
import com.myworkoutas.entreno.exception.ValidationException;
import com.myworkoutas.entreno.perfil.Perfil;
import com.myworkoutas.entreno.perfil.PerfilService;
import com.myworkoutas.entreno.util.CodigoError;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDate;
import java.util.Base64;
import java.util.List;
import java.util.UUID;

@Service
public class CuerpoService {

    static final int MAX_FOTOS = 120;
    static final int MAX_BYTES = 1_000_000;
    private static final LocalDate DESDE = LocalDate.of(2000, 1, 1);

    private final MedidaRepository medidas;
    private final FotoRepository fotos;
    private final PerfilService perfiles;
    private final Clock reloj;

    public CuerpoService(MedidaRepository medidas, FotoRepository fotos, PerfilService perfiles, Clock reloj) {
        this.medidas = medidas;
        this.fotos = fotos;
        this.perfiles = perfiles;
        this.reloj = reloj;
    }

    /** Una por dia: guardar el mismo dia la reemplaza. El peso mas reciente pasa al perfil y los planes se ajustan. */
    @Transactional
    public MedidaDTO guardar(Long usuario, MedidaDTO d) {
        Perfil p = perfiles.exigir(usuario);
        exigirFecha(p, d.fecha());
        Medida m = medidas.findByUsuarioIdAndFecha(usuario, d.fecha()).orElseGet(() -> {
            Medida n = new Medida();
            n.setId(UUID.randomUUID());
            n.setUsuarioId(usuario);
            n.setFecha(d.fecha());
            n.setCreation(reloj.instant());
            return n;
        });
        m.setPesoKg(redondo(d.pesoKg()));
        m.setCuelloCm(redondo(d.cuelloCm()));
        m.setPechoCm(redondo(d.pechoCm()));
        m.setCinturaCm(redondo(d.cinturaCm()));
        m.setCaderaCm(redondo(d.caderaCm()));
        m.setBrazoCm(redondo(d.brazoCm()));
        m.setMusloCm(redondo(d.musloCm()));
        m.setPantorrillaCm(redondo(d.pantorrillaCm()));
        medidas.saveAndFlush(m);
        medidas.findFirstByUsuarioIdAndPesoKgNotNullOrderByFechaDesc(usuario)
                .ifPresent(ultima -> perfiles.cambiarPeso(usuario, ultima.getPesoKg()));
        return MedidaDTO.de(m);
    }

    @Transactional(readOnly = true)
    public List<MedidaDTO> todas(Long usuario) {
        return medidas.findByUsuarioIdOrderByFechaAsc(usuario).stream().map(MedidaDTO::de).toList();
    }

    @Transactional
    public boolean borrar(Long usuario, LocalDate fecha) {
        Medida m = medidas.findByUsuarioIdAndFecha(usuario, fecha)
                .orElseThrow(() -> new ValidationException(Msj.medidaNoEncontrada, CodigoError.NO_ENCONTRADO));
        medidas.delete(m);
        return true;
    }

    @Transactional
    public FotoDTO guardarFoto(Long usuario, FotoDTO d) {
        exigirFecha(perfiles.exigir(usuario), d.fecha());
        if (fotos.countByUsuarioId(usuario) >= MAX_FOTOS) {
            throw new ValidationException(Msj.demasiadasFotos, CodigoError.DATO_INVALIDO);
        }
        byte[] datos;
        try {
            datos = Base64.getDecoder().decode(d.datos());
        } catch (IllegalArgumentException e) {
            throw new ValidationException(Msj.fotoInvalida, CodigoError.DATO_INVALIDO);
        }
        if (datos.length == 0 || datos.length > MAX_BYTES || !esImagen(datos)) {
            throw new ValidationException(Msj.fotoInvalida, CodigoError.DATO_INVALIDO);
        }
        Foto f = new Foto();
        f.setId(UUID.randomUUID());
        f.setUsuarioId(usuario);
        f.setFecha(d.fecha());
        f.setPose(d.pose());
        f.setTipo(d.tipo());
        f.setDatos(datos);
        f.setCreation(reloj.instant());
        fotos.save(f);
        return new FotoDTO(f.getId(), f.getFecha(), f.getPose(), f.getTipo(), "");
    }

    @Transactional(readOnly = true)
    public List<FotoDTO> fotos(Long usuario) {
        return fotos.fichas(usuario).stream()
                .map(x -> new FotoDTO(x.getId(), x.getFecha(), x.getPose(), null, null)).toList();
    }

    @Transactional(readOnly = true)
    public FotoDTO foto(Long usuario, UUID id) {
        Foto f = exigirFoto(usuario, id);
        return new FotoDTO(f.getId(), f.getFecha(), f.getPose(), f.getTipo(),
                Base64.getEncoder().encodeToString(f.getDatos()));
    }

    @Transactional
    public boolean borrarFoto(Long usuario, UUID id) {
        fotos.delete(exigirFoto(usuario, id));
        return true;
    }

    private Foto exigirFoto(Long usuario, UUID id) {
        return fotos.findByIdAndUsuarioId(id, usuario)
                .orElseThrow(() -> new ValidationException(Msj.fotoNoEncontrada, CodigoError.NO_ENCONTRADO));
    }

    private void exigirFecha(Perfil p, LocalDate fecha) {
        LocalDate hoy = LocalDate.ofInstant(reloj.instant(), p.zona());
        if (fecha.isAfter(hoy) || fecha.isBefore(DESDE)) {
            throw new ValidationException(Msj.fechaInvalida, CodigoError.DATO_INVALIDO);
        }
    }

    private static BigDecimal redondo(BigDecimal x) {
        return x == null ? null : x.setScale(1, RoundingMode.HALF_UP);
    }

    /** Solo JPEG, PNG o WebP de verdad, mirando los primeros bytes y no lo que diga el cliente. */
    static boolean esImagen(byte[] b) {
        boolean jpeg = b.length > 3 && (b[0] & 0xff) == 0xff && (b[1] & 0xff) == 0xd8;
        boolean png = b.length > 8 && (b[0] & 0xff) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G';
        boolean webp = b.length > 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P';
        return jpeg || png || webp;
    }
}
