import React, { useMemo } from 'react'

import { View } from 'react-native'

import Svg, { Path, Rect } from 'react-native-svg'

import type { Tramo } from '@sesion'
import { useColores } from '@tema'

import { Texto } from './Texto'

const ANCHO = 1000
const ALTO = 120

/** Barras = velocidad (alto); línea = inclinación. Las rampas ya vienen partidas en pedazos. */
export const barrasDe = (tramos: Tramo[]) => {
  const total = tramos[tramos.length - 1]?.hasta ?? 0
  const vMax = Math.max(6, ...tramos.map((t) => t.velocidad))
  const iMax = Math.max(6, ...tramos.map((t) => t.inclinacion))
  const x = (s: number) => (total ? (s / total) * ANCHO : 0)
  const barras = tramos.map((t) => ({
    x: x(t.desde),
    ancho: Math.max(1, x(t.hasta) - x(t.desde)),
    alto: (t.velocidad / vMax) * ALTO * 0.9,
  }))
  const yI = (i: number) => ALTO - (i / iMax) * ALTO * 0.9
  const linea = tramos.length
    ? tramos
        .map(
          (t, n) => `${n ? 'L' : 'M'}${x(t.desde).toFixed(1)} ${yI(t.inclinacion).toFixed(1)}H${x(t.hasta).toFixed(1)}`,
        )
        .join('')
    : ''
  return { barras, linea, vMax, iMax }
}

export const PerfilTramos: React.FC<{ tramos: Tramo[]; descripcion: string; alto?: number }> = ({
  tramos,
  descripcion,
  alto = 120,
}) => {
  const c = useColores()
  const { barras, linea } = useMemo(() => barrasDe(tramos), [tramos])
  const hayCuesta = tramos.some((t) => t.inclinacion > 0)
  return (
    <View style={{ gap: 6 }}>
      <View accessibilityRole="image" accessibilityLabel={descripcion} style={{ height: alto, width: '100%' }}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${ANCHO} ${ALTO}`} preserveAspectRatio="none">
          {barras.map((b, n) => (
            <Rect
              key={n}
              x={b.x}
              y={ALTO - b.alto}
              width={b.ancho}
              height={b.alto}
              fill={c.accion}
              fillOpacity={0.55}
            />
          ))}
          {hayCuesta && <Path d={linea} stroke={c.recuperar} strokeWidth={4} fill="none" />}
        </Svg>
      </View>
      <View style={{ flexDirection: 'row', gap: 16 }}>
        <Texto tam={13} color={c.accion}>
          ▮ Velocidad
        </Texto>
        {hayCuesta && (
          <Texto tam={13} color={c.recuperar}>
            ━ Inclinación
          </Texto>
        )}
      </View>
    </View>
  )
}
