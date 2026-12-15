package com.myworkoutas.entreno.util;

/** Catalogo de errorCode (documentación/codigos-de-error.md). */
public final class CodigoError {

    public static final int OK = 0;
    public static final int DUPLICADO = 101;
    public static final int NO_ENCONTRADO = 102;
    public static final int ERROR_DE_PROCESO = 103;
    public static final int DATO_INVALIDO = 120;
    /** El reloj del dispositivo va adelantado: el mismo entreno entra mas tarde. */
    public static final int EN_EL_FUTURO = 121;
    public static final int NO_AUTENTICADO = 401;
    public static final int SIN_PERMISO = 403;
    public static final int DEMASIADAS_PETICIONES = 429;
    public static final int SERVICIO_NO_DISPONIBLE = 503;

    private CodigoError() {}
}
