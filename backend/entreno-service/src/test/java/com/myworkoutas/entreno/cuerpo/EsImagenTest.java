package com.myworkoutas.entreno.cuerpo;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;

@DisplayName("una foto es imagen por sus primeros bytes, no por lo que diga el cliente")
class EsImagenTest {

    private static byte[] b(int... x) {
        byte[] r = new byte[x.length];
        for (int i = 0; i < x.length; i++) r[i] = (byte) x[i];
        return r;
    }

    @Test
    void reconoce() {
        assertThat(CuerpoService.esImagen(b(0xff, 0xd8, 0xff, 0xe0))).isTrue();
        assertThat(CuerpoService.esImagen(b(0x89, 'P', 'N', 'G', 13, 10, 26, 10, 0))).isTrue();
        assertThat(CuerpoService.esImagen("RIFF\0\0\0\0WEBPVP8 ".getBytes(StandardCharsets.ISO_8859_1))).isTrue();
    }

    @Test
    void rechaza() {
        assertThat(CuerpoService.esImagen(b(0xff, 0xd8))).isFalse();
        assertThat(CuerpoService.esImagen(b(0xff, 0x00, 0xff, 0xe0))).isFalse();
        assertThat(CuerpoService.esImagen(b(0x89, 'P', 'N', 'X', 13, 10, 26, 10, 0))).isFalse();
        assertThat(CuerpoService.esImagen(b(0x89, 'Q', 'N', 'G', 13, 10, 26, 10, 0))).isFalse();
        assertThat(CuerpoService.esImagen(b(0x89, 'P', 'M', 'G', 13, 10, 26, 10, 0))).isFalse();
        assertThat(CuerpoService.esImagen(b(0x89, 'P', 'N', 'G'))).isFalse();
        assertThat(CuerpoService.esImagen("RIFF\0\0\0\0WEBX1234".getBytes(StandardCharsets.ISO_8859_1))).isFalse();
        assertThat(CuerpoService.esImagen("RIFF\0\0\0\0WEXP1234".getBytes(StandardCharsets.ISO_8859_1))).isFalse();
        assertThat(CuerpoService.esImagen("RIFF\0\0\0\0WXBP1234".getBytes(StandardCharsets.ISO_8859_1))).isFalse();
        assertThat(CuerpoService.esImagen("RIFF\0\0\0\0XEBP1234".getBytes(StandardCharsets.ISO_8859_1))).isFalse();
        assertThat(CuerpoService.esImagen("RIFX\0\0\0\0WEBP1234".getBytes(StandardCharsets.ISO_8859_1))).isFalse();
        assertThat(CuerpoService.esImagen("RIXF\0\0\0\0WEBP1234".getBytes(StandardCharsets.ISO_8859_1))).isFalse();
        assertThat(CuerpoService.esImagen("RXFF\0\0\0\0WEBP1234".getBytes(StandardCharsets.ISO_8859_1))).isFalse();
        assertThat(CuerpoService.esImagen("XIFF\0\0\0\0WEBP1234".getBytes(StandardCharsets.ISO_8859_1))).isFalse();
        assertThat(CuerpoService.esImagen("RIFF\0\0\0\0WEBP".getBytes(StandardCharsets.ISO_8859_1))).isFalse();
    }
}
