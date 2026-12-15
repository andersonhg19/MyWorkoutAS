package com.myworkoutas.auth.service.impl;

import com.myworkoutas.auth.entity.Role;
import com.myworkoutas.auth.entity.User;
import com.myworkoutas.auth.repository.RoleRepository;
import com.myworkoutas.auth.repository.UserRepository;
import com.myworkoutas.auth.util.SecurityUtils;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

/**
 * Las cuentas con las que nace la instalacion. SIN CONTRASENAS NI NOMBRES EN EL CODIGO (el repo es publico):
 *  · SEED_ADMIN_PASSWORD crea "admin".
 *  · SEED_USUARIOS crea las demas: "alias|Nombre|clave|ROL", separadas por punto y coma. ROL es USER o ADMIN.
 * Sin la variable no se crea la cuenta. Cada cuenta se crea solo si su correo no existe: arrancar dos veces no
 * duplica ni pisa nada.
 */
@Slf4j
@Component
public class LoadData implements CommandLineRunner {

    static final String DOMINIO = "@myworkoutas.local";
    static final String ALIAS_ADMIN = "admin";

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.seed-data-enabled:true}")
    private boolean seedDataEnabled;

    @Value("${SEED_ADMIN_PASSWORD:}")
    private String adminPassword;

    @Value("${SEED_USUARIOS:}")
    private String usuarios;

    public LoadData(UserRepository userRepository, RoleRepository roleRepository,
                    PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (seedDataEnabled) {
            seedUsers();
        }
    }

    private void seedUsers() {
        /* Los dos roles los crea la migracion V1; si faltaran, la cuenta se
           crea sin el rol y se avisa: una cuenta sin rol se arregla desde la
           pantalla de administracion, un servicio que no arranca no. */
        Set<Role> deAdmin = rolesLlamados(SecurityUtils.ROL_ADMIN, SecurityUtils.ROL_USER);
        Set<Role> deUsuario = rolesLlamados(SecurityUtils.ROL_USER);

        int creadas = crearSiFalta("Administrador", ALIAS_ADMIN, adminPassword, deAdmin);
        for (String linea : (usuarios == null ? "" : usuarios).split(";")) {
            if (linea.isBlank()) continue;
            String[] p = linea.trim().split("\\|");
            if (p.length != 4) {
                log.warn("SEED_USUARIOS: se ignora una cuenta que no tiene la forma alias|Nombre|clave|ROL");
                continue;
            }
            creadas += crearSiFalta(p[1].trim(), p[0].trim().toLowerCase(Locale.ROOT), p[2],
                    SecurityUtils.ROL_ADMIN.equals(p[3].trim()) ? deAdmin : deUsuario);
        }
        log.info("Semilla de usuarios: {} cuenta(s) nueva(s)", creadas);
    }

    private int crearSiFalta(String nombre, String alias, String clave, Set<Role> roles) {
        String correo = alias + DOMINIO;
        if (userRepository.findByEmail(correo).isPresent()) {
            return 0;
        }
        if (clave == null || clave.isBlank()) {
            log.warn("No se crea la cuenta {}: no tiene clave", alias);
            return 0;
        }
        userRepository.save(User.builder()
                .name(nombre)
                .email(correo)
                .alias(aliasLibre(alias))
                .password(passwordEncoder.encode(clave))
                .active(true)
                .roles(new HashSet<>(roles))
                .build());
        return 1;
    }

    /** El alias pedido o, si ya es de otra cuenta, el primer "alias-N" libre. */
    private String aliasLibre(String alias) {
        String candidato = alias;
        for (int n = 2; userRepository.existsByAlias(candidato); n++) {
            candidato = alias + "-" + n;
        }
        if (!candidato.equals(alias)) {
            log.warn("El alias {} ya lo tiene otra cuenta; la semilla usa {}", alias, candidato);
        }
        return candidato;
    }

    private Set<Role> rolesLlamados(String... nombres) {
        Set<Role> encontrados = new HashSet<>();
        for (String nombre : nombres) {
            roleRepository.findByNameAndActiveTrue(nombre).ifPresentOrElse(
                    encontrados::add,
                    () -> log.warn("La semilla no encontro el rol {}; las cuentas se crean sin el", nombre));
        }
        return encontrados;
    }
}
