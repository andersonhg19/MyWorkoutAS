import { useEffect, useSyncExternalStore } from 'react'

import { EstadoSesion, Sesion } from '@sesion'
import { callar, decir, mantenerPantalla, pitar } from '@utils/dispositivo'

export const useEstadoSesion = (s: Sesion): EstadoSesion =>
  useSyncExternalStore(
    (o) => s.alCambiar(o),
    () => s.estado,
  )

/**
 * Voz, pantalla encendida y red de seguridad si la app se cierra con la banda andando. Pasar a otra app (música, un
 * video) NO la detiene: la máquina sigue contando y al volver se recupera todo. Ahí mandan su botón y la llave.
 */
export const useAcompanar = (s: Sesion, voz: boolean) => {
  useEffect(() => mantenerPantalla(), [])
  useEffect(() => {
    const alIrse = () => {
      if (document.visibilityState === 'hidden') callar()
    }
    document.addEventListener('visibilitychange', alIrse)
    return () => {
      document.removeEventListener('visibilitychange', alIrse)
      callar()
    }
  }, [])

  useEffect(
    () =>
      s.alAnunciar((a) => {
        if (a.tipo === 'cuenta' && voz) pitar()
        if (a.tipo === 'cambio') {
          if (voz) pitar(true)
          if (voz && a.tramo.aviso) decir(`${a.tramo.aviso}. ${a.tramo.velocidad.toFixed(1)} kilómetros por hora`)
        }
        if (a.tipo === 'plan-terminado' && voz) decir('Terminaste. La banda se está deteniendo')
      }),
    [s, voz],
  )

  useEffect(() => {
    const moviendo = () => s.estado.fase === 'andando' || s.estado.fase === 'cuenta'
    const cierre = (e: PageTransitionEvent) => {
      /* persisted: el teléfono la guarda dormida, no se cerró. */
      if (!e.persisted && moviendo()) void s.parar()
    }
    const tecla = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return
      e.preventDefault()
      void s.parar()
    }
    window.addEventListener('pagehide', cierre)
    window.addEventListener('keydown', tecla, true)
    return () => {
      window.removeEventListener('pagehide', cierre)
      window.removeEventListener('keydown', tecla, true)
    }
  }, [s])
}
