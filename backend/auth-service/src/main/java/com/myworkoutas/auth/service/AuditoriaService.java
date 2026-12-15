package com.myworkoutas.auth.service;

import com.myworkoutas.auth.dto.input.AuditoriaFilterDTO;
import com.myworkoutas.auth.dto.output.ResultDTO;

public interface AuditoriaService {

    ResultDTO consultar(AuditoriaFilterDTO filtro);
}
