package com.myworkoutas.auth.service;

import com.myworkoutas.auth.dto.input.AuthenticationRequest;
import com.myworkoutas.auth.dto.output.ResultDTO;
import com.myworkoutas.auth.entity.SesionCerrada;
import com.myworkoutas.auth.entity.User;
import com.myworkoutas.auth.enums.Message.Msj;
import com.myworkoutas.auth.repository.SesionCerradaRepository;
import com.myworkoutas.auth.repository.UserRepository;
import com.myworkoutas.auth.security.SecParams;
import com.myworkoutas.auth.util.Mensajes;
import com.myworkoutas.auth.util.SecurityUtils;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

/** Cerrar sesion (en este dispositivo o en todos) y borrar la propia cuenta. */
@Slf4j
@Service
public class SesionesService {

    private final UserRepository usuarios;
    private final SesionCerradaRepository cerradas;
    private final AuthenticationService autenticacion;
    private final SecParams parametros;
    private final Mensajes mensajes;

    public SesionesService(UserRepository usuarios, SesionCerradaRepository cerradas,
                           AuthenticationService autenticacion, SecParams parametros, Mensajes mensajes) {
        this.usuarios = usuarios;
        this.cerradas = cerradas;
        this.autenticacion = autenticacion;
        this.parametros = parametros;
        this.mensajes = mensajes;
    }

    /** Solo este dispositivo. Un token anterior a V10 no lleva sid: para no dejarlo vivo se cierran todas. */
    @Transactional
    public ResultDTO salir(Long usuario, String sid) {
        if (sid == null) return salirDeTodo(usuario);
        LocalDateTime ahora = LocalDateTime.now();
        cerradas.save(new SesionCerrada(sid, ahora));
        /* Pasado el plazo en que el token aun serviria para renovar, recordarlo no aporta nada. */
        long gracia = parametros.getRenovarGraciaDias() == null ? 0 : parametros.getRenovarGraciaDias();
        long vida = parametros.getExpiredTime() == null ? 0 : parametros.getExpiredTime() / 86_400_000L;
        cerradas.olvidarAnterioresA(ahora.minusDays(gracia + vida + 2));
        return new ResultDTO(Boolean.TRUE);
    }

    @Transactional
    public ResultDTO salirDeTodo(Long usuario) {
        usuarios.findById(usuario).ifPresent(User::revocarSesiones);
        return new ResultDTO(Boolean.TRUE);
    }

    /** Borra la cuenta de verdad. Exige la contrasena, con el mismo limite de intentos que el login. */
    @Transactional
    public ResultDTO borrarCuenta(Long usuario, String clave, String origen) {
        User user = usuarios.findByIdWithRoles(usuario).orElse(null);
        if (user == null) return new ResultDTO(false, mensajes.texto(Msj.userNotFound), 102);
        autenticacion.authenticate(new AuthenticationRequest(user.getAlias(), null, clave), origen);
        if (user.tieneRol(SecurityUtils.ROL_ADMIN) && usuarios.contarActivosConRol(SecurityUtils.ROL_ADMIN) <= 1) {
            return new ResultDTO(false, mensajes.texto(Msj.ultimoAdminNoSeBorra), 120);
        }
        usuarios.delete(user);
        usuarios.flush();
        log.info("Cuenta {} borrada por su dueno", usuario);
        return new ResultDTO(Boolean.TRUE);
    }
}
