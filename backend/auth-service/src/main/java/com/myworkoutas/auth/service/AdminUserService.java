package com.myworkoutas.auth.service;

import com.myworkoutas.auth.dto.input.AsignarRolesDTO;
import com.myworkoutas.auth.dto.input.UserFilterDTO;
import com.myworkoutas.auth.dto.input.UserSaveDTO;
import com.myworkoutas.auth.dto.output.ResultDTO;

public interface AdminUserService {

    ResultDTO getAll(UserFilterDTO filter);

    ResultDTO getById(Long id);

    ResultDTO crear(UserSaveDTO dto);

    /** Edita nombre, correo y alias de otra cuenta (el alias, si no llega, se conserva). */
    ResultDTO actualizar(UserSaveDTO dto);

    ResultDTO asignarRoles(Long userId, AsignarRolesDTO dto);

    ResultDTO cambiarActivacion(Long userId, boolean activar);
}
