import { useCallback, useEffect, useRef, useState } from 'react'

import { useCuenta } from '@contextos/Cuenta'
import { escribir, leer } from '@logica/almacen'
import type { ApiCasa } from '@servicios/casa'
import { mensajeDe } from '@utils/errores'

interface Copia<D> {
  dato: D
  cuando: string
}
export interface Datos<D> {
  dato: D | undefined
  /** Hora de la copia, si lo que se ve no es de ahora. */
  deAntes: string | null
  error: string | null
  recargar: () => Promise<void>
  poner: (d: D) => void
}

/** Muestra al instante lo último que se vio y lo cambia cuando responde el servidor. */
export const useDatos = <D>(nombre: string, traer: (api: ApiCasa) => Promise<D>): Datos<D> => {
  const { api, activa, version } = useCuenta()
  const clave = `mwas.cache.${activa?.userId ?? 0}.${nombre}`
  const [estado, setEstado] = useState<{ clave: string; dato?: D; deAntes: string | null; error: string | null }>({
    clave,
    deAntes: null,
    error: null,
  })
  const pedirlo = useRef(traer)
  pedirlo.current = traer
  const vigente = useRef(clave)
  vigente.current = clave

  const poner = useCallback(
    (dato: D) => {
      if (vigente.current !== clave) return
      setEstado({ clave, dato, deAntes: null, error: null })
      void escribir(clave, { dato, cuando: new Date().toISOString() })
    },
    [clave],
  )

  const recargar = useCallback(async () => {
    if (!api) return
    try {
      poner(await pedirlo.current(api))
    } catch (e) {
      const error = mensajeDe(e)
      if (vigente.current === clave)
        setEstado((x) => ({ ...(x.clave === clave ? x : { clave, deAntes: null }), error }))
    }
  }, [api, clave, poner])

  useEffect(() => {
    const abrir = async () => {
      const copia = await leer<Copia<D>>(clave)
      if (copia && vigente.current === clave) {
        setEstado((x) =>
          x.clave === clave && x.dato !== undefined
            ? x
            : { clave, dato: copia.dato, deAntes: copia.cuando, error: null },
        )
      }
      await recargar()
    }
    void abrir()
  }, [clave, recargar, version])

  const mio = estado.clave === clave
  return {
    dato: mio ? estado.dato : undefined,
    deAntes: mio ? estado.deAntes : null,
    error: mio ? estado.error : null,
    recargar,
    poner,
  }
}
