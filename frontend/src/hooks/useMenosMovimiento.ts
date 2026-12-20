import { useEffect, useState } from 'react'

import { AccessibilityInfo } from 'react-native'

/* Lo que se sabe desde el primer cuadro: así nada alcanza a moverse antes de enterarse. */
const alAbrir = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Si la persona pidió menos movimiento en su teléfono, las animaciones quedan quietas. El único sitio que lo mira. */
export const useMenosMovimiento = () => {
  const [menos, setMenos] = useState(alAbrir)
  useEffect(() => {
    let vivo = true
    void AccessibilityInfo.isReduceMotionEnabled?.()
      .then((x) => vivo && setMenos(!!x))
      .catch(() => undefined)
    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', (x: boolean) => setMenos(x))
    return () => {
      vivo = false
      sub?.remove?.()
    }
  }, [])
  return menos
}
