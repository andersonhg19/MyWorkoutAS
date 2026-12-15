package com.myworkoutas.entreno.dto;

import org.springframework.data.domain.Page;

import java.util.List;

public record PageDTO<T>(List<T> content, int page, int size, long totalElements, int totalPages) {

    public static <T> PageDTO<T> de(Page<T> p) {
        return new PageDTO<>(p.getContent(), p.getNumber(), p.getSize(), p.getTotalElements(), p.getTotalPages());
    }
}
