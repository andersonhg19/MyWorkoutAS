import React, { useEffect, useId, useState } from 'react'

import { View } from 'react-native'

import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg'

import { useColores } from '@tema'

interface Props {
  /** De 0 a 1; más de 1 se ve lleno. */
  parte: number
  tam?: number
  grosor?: number
  colores?: [string, string]
  descripcion: string
  children?: React.ReactNode
}

const quieto = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Anillo de progreso con degradado, como los de actividad. Se llena al aparecer. */
export const Anillo: React.FC<Props> = ({ parte, tam = 96, grosor = 10, colores, descripcion, children }) => {
  const c = useColores()
  const id = useId().replace(/:/g, '')
  const meta = Math.max(0, Math.min(1, parte))
  const [visto, setVisto] = useState(quieto() ? meta : 0)
  useEffect(() => {
    if (quieto() || typeof requestAnimationFrame === 'undefined') return setVisto(meta)
    let desde: number | null = null
    let cuadro = 0
    const inicio = visto
    const paso = (t: number) => {
      desde ??= t
      const k = Math.min(1, (t - desde) / 700)
      setVisto(inicio + (meta - inicio) * (1 - (1 - k) ** 3))
      if (k < 1) cuadro = requestAnimationFrame(paso)
    }
    cuadro = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(cuadro)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meta])
  const r = (tam - grosor) / 2
  const largo = 2 * Math.PI * r
  const [a, b] = colores ?? c.degradado
  return (
    <View accessibilityRole="image" accessibilityLabel={descripcion} style={{ width: tam, height: tam }}>
      <Svg width={tam} height={tam}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={a} />
            <Stop offset="1" stopColor={b} />
          </LinearGradient>
        </Defs>
        <Circle cx={tam / 2} cy={tam / 2} r={r} stroke={c.hundido} strokeWidth={grosor} fill="none" />
        <Circle
          cx={tam / 2}
          cy={tam / 2}
          r={r}
          stroke={`url(#${id})`}
          strokeWidth={grosor}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${largo} ${largo}`}
          strokeDashoffset={largo * (1 - visto)}
          transform={`rotate(-90 ${tam / 2} ${tam / 2})`}
        />
      </Svg>
      <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>{children}</View>
    </View>
  )
}
