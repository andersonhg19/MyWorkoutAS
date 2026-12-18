import { useCallback } from 'react'

import { useCuenta } from '@contextos/Cuenta'
import type { Perfil } from '@servicios/casa'

/** Lo que cambia: campos del perfil y claves de `entreno` (undefined = quitarla). */
export interface CambioPerfil {
  campos?: Partial<Omit<Perfil, 'entreno' | 'plan' | 'casa'>>
  entreno?: Record<string, unknown>
}

/** Aplica solo lo que cambia sobre un perfil: el resto queda como venga. */
export const aplicarCambio = (p: Perfil, c: CambioPerfil): Perfil => {
  const entreno: Record<string, unknown> = { ...p.entreno }
  for (const [k, v] of Object.entries(c.entreno ?? {})) {
    if (v === undefined) delete entreno[k]
    else entreno[k] = v
  }
  return { ...p, ...c.campos, entreno: entreno as Perfil['entreno'] }
}

/**
 * Guarda un cambio del perfil sin pisar lo que otro dispositivo guardó: lo muestra al instante, lee el perfil
 * más reciente del servidor, le aplica SOLO este cambio y lo guarda. Si falla, vuelve a lo de antes y lanza.
 */
export const useGuardarPerfil = () => {
  const { perfil, api, ponerPerfil } = useCuenta()
  return useCallback(
    async (c: CambioPerfil) => {
      if (!perfil || !api) return
      ponerPerfil(aplicarCambio(perfil, c))
      try {
        const fresco = (await api.perfil()) ?? perfil
        const { plan, casa, ...resto } = aplicarCambio(fresco, c)
        const guardado = await api.guardarPerfil(resto as Perfil)
        ponerPerfil({ ...(guardado ?? resto), plan, casa } as Perfil)
      } catch (e) {
        ponerPerfil(perfil)
        throw e
      }
    },
    [perfil, api, ponerPerfil],
  )
}
