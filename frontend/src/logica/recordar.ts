/* Lo que la persona eligió en una pantalla (filtros, pestaña, semana) sigue igual cuando vuelve a ella.
 * Vive en memoria mientras la app está abierta y, en la web, también en sessionStorage: sobrevive a recargar
 * la pestaña, pero no se mezcla entre cuentas ni se queda para siempre. */
import { useCallback, useState } from 'react'

const memoria = new Map<string, unknown>()
const PREFIJO = 'mwas.recordar.'

const sesion = (): Storage | null => {
  try {
    return typeof window !== 'undefined' && window.sessionStorage ? window.sessionStorage : null
  } catch {
    return null
  }
}

export const leerRecordado = <T>(clave: string, inicial: T): T => {
  if (memoria.has(clave)) return memoria.get(clave) as T
  const crudo = sesion()?.getItem(PREFIJO + clave)
  if (crudo == null) return inicial
  try {
    const valor = JSON.parse(crudo) as T
    memoria.set(clave, valor)
    return valor
  } catch {
    return inicial
  }
}

export const guardarRecordado = <T>(clave: string, valor: T) => {
  memoria.set(clave, valor)
  try {
    sesion()?.setItem(PREFIJO + clave, JSON.stringify(valor))
  } catch {
    /* Sin espacio o en modo privado: basta con la memoria. */
  }
}

/** Al salir de la cuenta: lo elegido por una persona no lo ve la siguiente. */
export const olvidarTodo = () => {
  memoria.clear()
  const s = sesion()
  if (!s) return
  for (let i = s.length - 1; i >= 0; i--) {
    const k = s.key(i)
    if (k?.startsWith(PREFIJO)) s.removeItem(k)
  }
}

/** Como useState, pero lo elegido sigue ahí al volver a la pantalla. */
export const useRecordado = <T>(clave: string, inicial: T): [T, (v: T) => void] => {
  const [valor, ponerValor] = useState<T>(() => leerRecordado(clave, inicial))
  const poner = useCallback(
    (v: T) => {
      guardarRecordado(clave, v)
      ponerValor(v)
    },
    [clave],
  )
  return [valor, poner]
}
