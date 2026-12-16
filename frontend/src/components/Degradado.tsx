import React, { useId } from 'react'

import { StyleSheet, View } from 'react-native'

import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'

interface Props {
  colores: [string, string]
  /** De arriba a la izquierda hacia abajo a la derecha, salvo que se pida vertical. */
  vertical?: boolean
  opacidad?: number
  radio?: number
}

/** Fondo en degradado que llena a su padre. No recibe toques: lo de encima sigue funcionando. */
export const Degradado: React.FC<Props> = ({ colores, vertical, opacidad = 1, radio = 0 }) => {
  const id = useId().replace(/:/g, '')
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radio, overflow: 'hidden' }]}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2={vertical ? '0' : '1'} y2="1">
            <Stop offset="0" stopColor={colores[0]} stopOpacity={opacidad} />
            <Stop offset="1" stopColor={colores[1]} stopOpacity={opacidad} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  )
}
