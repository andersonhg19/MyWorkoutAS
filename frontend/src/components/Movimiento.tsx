import React, { useEffect, useMemo, useState } from 'react'

import { AccessibilityInfo, Image } from 'react-native'

import { IdMovimiento, movimientoDe, svgMovimiento } from '@logica/movimiento'

/** Si la persona pidió menos movimiento en su teléfono, las animaciones quedan quietas. */
export const useMenosMovimiento = () => {
  const [menos, setMenos] = useState(false)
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

interface Props {
  /** El ejercicio por su nombre, o el movimiento ya elegido. */
  nombre?: string
  id?: IdMovimiento
  tam?: number
  quieto?: boolean
}

/** Figura animada que repite el ejercicio en bucle. */
export const Movimiento: React.FC<Props> = ({ nombre = '', id, tam = 200, quieto }) => {
  const menos = useMenosMovimiento()
  const mov = id ?? movimientoDe(nombre)
  const parado = quieto || menos
  const uri = useMemo(
    () => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMovimiento(mov, parado))}`,
    [mov, parado],
  )
  return (
    <Image
      source={{ uri }}
      accessibilityLabel={nombre ? `Cómo se hace: ${nombre}` : mov}
      style={{ width: tam, height: (tam * 180) / 200 }}
      resizeMode="contain"
    />
  )
}
