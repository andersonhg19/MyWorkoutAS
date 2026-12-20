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
  /** Aún no hay nada que mostrar: ni copia ni respuesta ni error. */
  cargando: boolean
  /** Hora de la copia, si lo que se ve no es de ahora. */
  deAntes: string | null
  error: string | null
  recargar: () => Promise<void>
  poner: (d: D) => void
}

/* Varias piezas de una pantalla miran el mismo dato: se pide una vez y, si una lo cambia, se enteran todas. */
const oyentes = new Map<string, Set<(dato: unknown) => void>>()
const enCurso = new Map<string, { api: ApiCasa; pedido: Promise<void> }>()

/** Muestra al instante lo último que se vio y lo cambia cuando responde el servidor. */
/** `vale`: ms en que la copia sirve sin volver a pedirla; para lo que cuesta traer y casi no cambia. */
export const useDatos = <D>(nombre: string, traer: (api: ApiCasa) => Promise<D>, vale = 0): Datos<D> => {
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
  const alAbrir = useRef(version)
  vigente.current = clave

  const poner = useCallback(
    (dato: D) => {
      if (vigente.current !== clave) return
      oyentes.get(clave)?.forEach((avisar) => avisar(dato))
      void escribir(clave, { dato, cuando: new Date().toISOString() })
    },
    [clave],
  )

  /* `unirse`: al abrir sirve la petición que otra pieza ya hizo; al recargar se pide de nuevo, por si algo cambió. */
  const pedir = useCallback(
    async (unirse: boolean) => {
      if (!api) return
      const ya = enCurso.get(clave)
      const pedido = unirse && ya?.api === api ? ya.pedido : pedirlo.current(api).then(poner)
      enCurso.set(clave, { api, pedido })
      try {
        await pedido
      } catch (e) {
        const error = mensajeDe(e)
        if (vigente.current === clave)
          setEstado((x) => ({ ...(x.clave === clave ? x : { clave, deAntes: null }), error }))
      } finally {
        if (enCurso.get(clave)?.pedido === pedido) enCurso.delete(clave)
      }
    },
    [api, clave, poner],
  )
  const recargar = useCallback(() => pedir(false), [pedir])

  useEffect(() => {
    const grupo = oyentes.get(clave) ?? new Set()
    const avisar = (dato: unknown) => setEstado({ clave, dato: dato as D, deAntes: null, error: null })
    oyentes.set(clave, grupo.add(avisar))
    return () => void grupo.delete(avisar)
  }, [clave])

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
      const fresca = copia && version === alAbrir.current && Date.now() - Date.parse(copia.cuando) < vale
      if (!fresca) await pedir(true)
    }
    void abrir()
  }, [clave, pedir, version, vale])

  const mio = estado.clave === clave
  const dato = mio ? estado.dato : undefined
  const error = mio ? estado.error : null
  return {
    dato,
    cargando: !!api && dato === undefined && error === null,
    deAntes: mio ? estado.deAntes : null,
    error,
    recargar,
    poner,
  }
}
