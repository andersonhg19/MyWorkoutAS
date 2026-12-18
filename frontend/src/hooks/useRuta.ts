import { useCallback, useEffect, useState } from 'react'

const leerHash = () => (globalThis.location?.hash ?? '').replace(/^#\/?/, '')

/** Las rutas visitadas en esta pestaña, para que «‹ Volver» y el atrás del teléfono hagan lo mismo. */
const pila: string[] = []

/** Anota una ruta nueva y dice si fue la misma, un paso atrás o una nueva. */
export const anotarRuta = (p: string[], r: string): 'igual' | 'atras' | 'nueva' => {
  const n = p.length
  if (p[n - 1] === r) return 'igual'
  if (p[n - 2] === r) {
    p.pop()
    return 'atras'
  }
  p.push(r)
  return 'nueva'
}

/** Ir a la ruta anterior de la pila es «atrás»: no se apila otra entrada, así el atrás del teléfono no da vueltas. */
export const esVolver = (p: string[], r: string) => p.length >= 2 && p[p.length - 2] === r

/** La dirección va en el # para que el botón "atrás" del teléfono funcione sin librería de navegación. */
export const useRuta = (inicial: string): [string[], (r: string) => void] => {
  const [ruta, setRuta] = useState(() => {
    const r = leerHash() || inicial
    if (!pila.length) pila.push(r)
    return r
  })
  useEffect(() => {
    if (!globalThis.location) return
    const cambio = () => {
      const r = leerHash() || inicial
      anotarRuta(pila, r)
      setRuta(r)
    }
    window.addEventListener('hashchange', cambio)
    return () => window.removeEventListener('hashchange', cambio)
  }, [inicial])
  const ir = useCallback((r: string) => {
    if (globalThis.location) {
      if (esVolver(pila, r) && globalThis.history?.length > 1) {
        /* El evento hashchange quita la ruta de la pila y cambia la pantalla. */
        globalThis.history.back()
        return
      }
      globalThis.location.hash = `/${r}`
    } else anotarRuta(pila, r)
    setRuta(r)
  }, [])
  return [ruta.split('/'), ir]
}
