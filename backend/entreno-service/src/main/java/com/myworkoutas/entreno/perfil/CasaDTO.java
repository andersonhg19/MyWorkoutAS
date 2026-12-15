package com.myworkoutas.entreno.perfil;

public record CasaDTO(String nombre, String codigo, String zona) {

    static CasaDTO de(Hogar h) {
        return new CasaDTO(h.getNombre(), h.getCodigo(), h.getZona());
    }
}
