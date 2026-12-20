import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

import { escribir, leer } from '@logica/almacen'
import { usarIdioma } from '@logica/formato'
import { pedir } from '@servicios/api'

export type T = (clave: string, porDefecto: string, datos?: Record<string, string | number>) => string

const poner = (texto: string, datos?: Record<string, string | number>) =>
  datos ? texto.replace(/\{(\w+)\}/g, (todo, k: string) => String(datos[k] ?? todo)) : texto

const Contexto = createContext<T>((_, porDefecto, datos) => poner(porDefecto, datos))

/** La web trae el español puesto: el servidor solo aporta traducciones y cambios, y sin red todo se sigue leyendo. */
export const ProveedorIdioma: React.FC<React.PropsWithChildren<{ idioma: string }>> = ({ idioma, children }) => {
  /* Horas, fechas y miles salen en el idioma elegido. Repetirlo no cambia nada. */
  usarIdioma(idioma)
  const [textos, setTextos] = useState<Record<string, string>>({})
  useEffect(() => {
    let vigente = true
    const clave = `mwas.textos.${idioma}`
    const usar = (t: Record<string, string> | null) => {
      if (vigente && t) setTextos(t)
    }
    const traer = async () => {
      usar((await leer<Record<string, string>>(clave)) ?? {})
      const t = await pedir<Record<string, string>>('LANGUAGE-SERVICE', `/language/labels/${idioma}`)
      usar(t)
      await escribir(clave, t)
    }
    void traer().catch(() => undefined)
    return () => {
      vigente = false
    }
  }, [idioma])
  const t = useCallback<T>((clave, porDefecto, datos) => poner(textos[clave] ?? porDefecto, datos), [textos])
  return <Contexto.Provider value={useMemo(() => t, [t])}>{children}</Contexto.Provider>
}

export const useT = (): T => useContext(Contexto)
