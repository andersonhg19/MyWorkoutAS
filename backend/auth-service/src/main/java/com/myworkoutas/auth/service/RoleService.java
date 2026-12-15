package com.myworkoutas.auth.service;

import com.myworkoutas.auth.dto.input.RoleSaveDTO;
import com.myworkoutas.auth.dto.output.ResultDTO;

public interface RoleService {

    ResultDTO getAll();

    ResultDTO saveAndUpdate(RoleSaveDTO dto);

    ResultDTO desactivar(Long id);
}
