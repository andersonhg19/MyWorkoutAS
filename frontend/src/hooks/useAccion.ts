import { useCallback, useEffect, useRef, useState } from 'react'

import { mensajeDe } from '@utils/errores'

import { CambioPerfil, useGuardarPerfil } from './useGuardarPerfil'

export interface Accion {
  /** Hace la llamada y dice si salió bien. Mientras una va en camino, otro toque no lanza otra. */
  hacer: (f: () => Promise<unknown> | undefined, alAcabar?: () => unknown) => Promise<boolean>
  ocupado: boolean
  falla: string | null
  limpiar: () => void
}

/** «Ocupado + error + hacer», que cada pantalla repetía a su manera. */
export const useAccion = (porDefecto?: string): Accion => {
  const [ocupado, setOcupado] = useState(false)
  const [falla, setFalla] = useState<string | null>(null)
  const enCurso = useRef(false)
  const vivo = useRef(true)
  useEffect(() => {
    vivo.current = true
    return () => void (vivo.current = false)
  }, [])
  const hacer = useCallback<Accion['hacer']>(
    async (f, alAcabar) => {
      if (enCurso.current) return false
      enCurso.current = true
      setFalla(null)
      setOcupado(true)
      try {
        await f()
        await alAcabar?.()
        return true
      } catch (e) {
        if (vivo.current) setFalla(mensajeDe(e, porDefecto))
        return false
      } finally {
        enCurso.current = false
        if (vivo.current) setOcupado(false)
      }
    },
    [porDefecto],
  )
  const limpiar = useCallback(() => setFalla(null), [])
  return { hacer, ocupado, falla, limpiar }
}

/** Cambiar algo del perfil y enterarse si falló (ya revertido). Varios cambios seguidos van en fila, no se pierden. */
export const useCambioPerfil = () => {
  const guardar = useGuardarPerfil()
  const [error, setError] = useState<string | null>(null)
  const cambiar = useCallback(
    async (c: CambioPerfil) => {
      setError(null)
      try {
        await guardar(c)
        return true
      } catch (e) {
        setError(mensajeDe(e))
        return false
      }
    },
    [guardar],
  )
  return { cambiar, error }
}
