package com.myworkoutas.entreno.aviso;

import java.time.Instant;

/**
 * @param tema a que se suscribe la app de avisos del telefono
 * @param enlace lo que se pega en el Atajo para que avise de vuelta; solo sale al vincular (aqui solo hay su huella)
 * @param ultimoArranque cuando el Atajo dijo que el reloj empezo; la web abierta arranca la cinta
 * @param ultimoFin cuando el reloj termino; la web abierta para la cinta
 * @param atajoUrl el Atajo ya armado, el mismo para todas las personas; null si aun no esta publicado
 */
public record EstadoRelojDTO(boolean vinculado, String tema, String enlace, String atajoUrl,
                             Instant ultimoAviso, Instant ultimoArranque, Instant ultimoFin) { }
