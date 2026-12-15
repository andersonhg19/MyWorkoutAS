import { useEffect, useSyncExternalStore } from 'react'

import { EstadoSesion, Sesion } from '@sesion'
import { decir, mantenerPantalla, pitar } from '@utils/dispositivo'

const OCULTA_PAUSA_MS = 10000

export const useEstadoSesion = (s: Sesion): EstadoSesion =>
  useSyncExternalStore(
    (o) => s.alCambiar(o),
    () => s.estado,
  )

/** Voz, pantalla encendida y red de seguridad si la página se oculta o se cierra con la banda andando. */
export const useAcompanar = (s: Sesion, voz: boolean) => {
  useEffect(() => mantenerPantalla(), [])

  useEffect(
    () =>
      s.alAnunciar((a) => {
        if (a.tipo === 'cuenta') pitar()
        if (a.tipo === 'cambio') {
          pitar(true)
          if (voz && a.tramo.aviso) decir(`${a.tramo.aviso}. ${a.tramo.velocidad.toFixed(1)} kilómetros por hora`)
        }
        if (a.tipo === 'plan-terminado' && voz) decir('Terminaste. La banda se está deteniendo')
      }),
    [s, voz],
  )

  useEffect(() => {
    let reloj: ReturnType<typeof setTimeout> | null = null
    const moviendo = () => s.estado.fase === 'andando' || s.estado.fase === 'cuenta'
    const visibilidad = () => {
      if (reloj) clearTimeout(reloj)
      reloj = null
      if (document.visibilityState === 'hidden' && moviendo()) {
        reloj = setTimeout(() => {
          if (moviendo()) void s.pausar().catch(() => s.parar())
        }, OCULTA_PAUSA_MS)
      }
    }
    const cierre = () => {
      if (moviendo()) void s.parar()
    }
    const tecla = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return
      e.preventDefault()
      void s.parar()
    }
    document.addEventListener('visibilitychange', visibilidad)
    window.addEventListener('pagehide', cierre)
    window.addEventListener('keydown', tecla, true)
    return () => {
      if (reloj) clearTimeout(reloj)
      document.removeEventListener('visibilitychange', visibilidad)
      window.removeEventListener('pagehide', cierre)
      window.removeEventListener('keydown', tecla, true)
    }
  }, [s])
}
