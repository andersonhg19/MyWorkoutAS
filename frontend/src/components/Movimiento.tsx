import React, { useMemo } from 'react'

import { Image } from 'react-native'

import { useT } from '@contextos/Idioma'
import { useMenosMovimiento } from '@hooks/useMenosMovimiento'
import { IdMovimiento, movimientoDe, svgMovimiento } from '@logica/movimiento'

interface Props {
  /** El ejercicio por su nombre, o el movimiento ya elegido. */
  nombre?: string
  id?: IdMovimiento
  tam?: number
  quieto?: boolean
}

/** Figura animada que repite el ejercicio en bucle. */
export const Movimiento: React.FC<Props> = ({ nombre = '', id, tam = 200, quieto }) => {
  const t = useT()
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
      accessibilityLabel={nombre ? t('fuerza.como_n', 'Cómo se hace: {n}', { n: nombre }) : mov}
      style={{ width: tam, height: (tam * 180) / 200 }}
      resizeMode="contain"
    />
  )
}
