import { useEffect, useRef } from 'react'

/* Algunos navegadores (Bluefy) guardan la página vieja aunque el servidor diga "no-cache".
   Al abrir la app o volver a ella, se compara el paquete que sirve el servidor con el cargado:
   si cambió y no hay entreno en curso, se recarga con la versión nueva. */

const PAQUETE = /_expo\/static\/js\/web\/index-[0-9a-f]+\.js/

export const paqueteDe = (html: string): string | null => PAQUETE.exec(html)?.[0] ?? null

export const useActualizar = (ocupado: boolean): void => {
  const libre = useRef(!ocupado)
  libre.current = !ocupado
  useEffect(() => {
    const doc = globalThis.document
    if (!doc?.querySelector || typeof fetch !== 'function') return
    const cargado = paqueteDe(doc.querySelector('script[src*="_expo/static/js/web/index-"]')?.getAttribute('src') ?? '')
    if (!cargado) return
    const revisar = async () => {
      if (!libre.current || doc.visibilityState === 'hidden') return
      try {
        const nuevo = paqueteDe(await (await fetch('/', { cache: 'no-store' })).text())
        if (nuevo && nuevo !== cargado && libre.current) {
          const url = new URL(globalThis.location.href)
          url.searchParams.set('v', nuevo.slice(-12, -3))
          globalThis.location.replace(url.toString())
        }
      } catch {
        /* Sin red: se queda con la que tiene. */
      }
    }
    void revisar()
    doc.addEventListener('visibilitychange', revisar)
    const cada = setInterval(() => void revisar(), 10 * 60_000)
    return () => {
      doc.removeEventListener('visibilitychange', revisar)
      clearInterval(cada)
    }
  }, [])
}
