import { useCallback, useEffect, useState } from 'react'

const leerHash = () => (globalThis.location?.hash ?? '').replace(/^#\/?/, '')

/** La dirección va en el # para que el botón "atrás" del teléfono funcione sin librería de navegación. */
export const useRuta = (inicial: string): [string[], (r: string) => void] => {
  const [ruta, setRuta] = useState(() => leerHash() || inicial)
  useEffect(() => {
    if (!globalThis.location) return
    const cambio = () => setRuta(leerHash() || inicial)
    window.addEventListener('hashchange', cambio)
    return () => window.removeEventListener('hashchange', cambio)
  }, [inicial])
  const ir = useCallback((r: string) => {
    if (globalThis.location) globalThis.location.hash = `/${r}`
    setRuta(r)
  }, [])
  return [ruta.split('/'), ir]
}
