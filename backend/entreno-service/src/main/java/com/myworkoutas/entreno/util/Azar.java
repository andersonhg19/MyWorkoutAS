package com.myworkoutas.entreno.util;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.HexFormat;

public final class Azar {

    /** Sin 0/O ni 1/I/L: el codigo se dicta de viva voz. */
    private static final String LETRAS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    private static final SecureRandom DADO = new SecureRandom();

    private Azar() {}

    public static String codigo(int largo) {
        StringBuilder s = new StringBuilder(largo);
        for (int i = 0; i < largo; i++) s.append(LETRAS.charAt(DADO.nextInt(LETRAS.length())));
        return s.toString();
    }

    /** 128 bits en hexadecimal. */
    public static String secreto() {
        byte[] b = new byte[16];
        DADO.nextBytes(b);
        return HexFormat.of().formatHex(b);
    }

    public static String sha256(String texto) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(texto.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException imposible) {
            throw new IllegalStateException(imposible);
        }
    }
}
