package com.myworkoutas.auth.mapper;

import com.myworkoutas.auth.dto.output.ResultUserDTO;
import com.myworkoutas.auth.entity.User;

public interface UserMapper {

    ResultUserDTO toResultDTO(User user);

    User toEntity(ResultUserDTO dto);
}
