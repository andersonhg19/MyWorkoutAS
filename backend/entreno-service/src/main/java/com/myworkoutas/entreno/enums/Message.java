package com.myworkoutas.entreno.enums;

/** Claves de los mensajes al usuario. El texto vive en messages_es.properties. */
public final class Message {

    private Message() {}

    public enum Msj {
        sesionSinUsuario,
        sinPermiso,
        rutaInvalida,
        rutaNoEncontrada,
        metodoNoPermitido,
        datosInvalidos,
        campoValorInvalido,
        campoTipoInvalido,
        cuerpoInvalido,
        parametroFaltante,
        parametroInvalido,
        conflictoConcurrente,
        contenidoNoSoportado,
        errorInesperado,
        perfilIncompleto,
        entrenoNoEncontrado,
        entrenoEnElFuturo,
        entrenoMuyViejo,
        casaNoEncontrada,
        casaLlena,
        demasiadosIntentos,
        yaTienesCasa,
        sinCasa,
        pausaInvalida,
        sinPausa,
        relojSinVincular,
        avisoNoSalio,
        medidaNoEncontrada,
        fotoNoEncontrada,
        fotoInvalida,
        demasiadasFotos,
        fechaInvalida,
        ayunoAbierto,
        sinAyuno,
        horaInvalida,
        cicloNoEncontrado,
        sintomaInvalido,
        comidaNoEncontrada,
        ayunoSeCruza,
        comidaAbierta,
        comidaInvalida,
        comidaEnAyuno,
        nadaQueDeshacer,
        cuentaNoBorrada,
        sinProtectores
    }
}
