import React, { useId, useMemo } from 'react'

import { View } from 'react-native'

import Svg, { ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg'

import { Tramo, vaCorriendo, vo2 } from '@sesion'
import { useColores } from '@tema'

export interface Escalon {
  s: number
  esfuerzo: number
}

const ANCHO = 1000
const ALTO = 100

/** Tramos del plan a escalones de esfuerzo ACSM: una caminata plana también tiene forma. */
export const escalonesDe = (tramos: Tramo[]): Escalon[] =>
  tramos.map((t) => ({
    s: t.desde,
    esfuerzo: vo2(t.velocidad, t.inclinacion, vaCorriendo(t.velocidad, t.intencion === 'correr')),
  }))

export const trazo = (escalones: Escalon[], total: number): string => {
  if (escalones.length === 0 || total <= 0) return ''
  const techo = Math.max(20, ...escalones.map((e) => e.esfuerzo))
  const x = (s: number) => ((Math.min(s, total) / total) * ANCHO).toFixed(1)
  const y = (e: number) => (ALTO - (e / techo) * ALTO * 0.94).toFixed(1)
  const puntos = escalones.map((e, n) => `V${y(e.esfuerzo)}H${x(escalones[n + 1]?.s ?? total)}`).join('')
  return `M0 ${ALTO}${puntos}V${ALTO}Z`
}

/** Solo el borde de arriba del perfil: la línea que brilla. */
export const borde = (escalones: Escalon[], total: number): string => {
  if (escalones.length === 0 || total <= 0) return ''
  const techo = Math.max(20, ...escalones.map((e) => e.esfuerzo))
  const x = (s: number) => ((Math.min(s, total) / total) * ANCHO).toFixed(1)
  const y = (e: number) => (ALTO - (e / techo) * ALTO * 0.94).toFixed(1)
  const [primero, ...resto] = escalones
  return (
    `M0 ${y(primero.esfuerzo)}H${x(resto[0]?.s ?? total)}` +
    resto.map((e, n) => `V${y(e.esfuerzo)}H${x(resto[n + 1]?.s ?? total)}`).join('')
  )
}

interface Props {
  escalones: Escalon[]
  total: number
  /** Segundos ya recorridos; lo que falta se ve apagado. */
  hecho?: number
  alto?: number
  descripcion: string
}

/** Relleno apagado en degradado y solo el borde de arriba brillante: elegante y fácil de leer. */
export const Silueta: React.FC<Props> = ({ escalones, total, hecho, alto = 80, descripcion }) => {
  const c = useColores()
  const id = useId().replace(/:/g, '')
  const d = useMemo(() => trazo(escalones, total), [escalones, total])
  const linea = useMemo(() => borde(escalones, total), [escalones, total])
  const avance = hecho === undefined ? ANCHO : Math.min(1, hecho / total) * ANCHO
  const [a, b] = c.degradado
  return (
    <View accessibilityRole="image" accessibilityLabel={descripcion} style={{ height: alto, width: '100%' }}>
      <Svg width="100%" height="100%" viewBox={`0 -4 ${ANCHO} ${ALTO + 4}`} preserveAspectRatio="none">
        <Defs>
          <ClipPath id={`h${id}`}>
            <Rect x={0} y={-4} width={avance} height={ALTO + 4} />
          </ClipPath>
          <LinearGradient id={`r${id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={a} stopOpacity={0.42} />
            <Stop offset="1" stopColor={b} stopOpacity={0.06} />
          </LinearGradient>
          <LinearGradient id={`l${id}`} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={a} />
            <Stop offset="1" stopColor={b} />
          </LinearGradient>
        </Defs>
        <Path d={d} fill="#FFFFFF" fillOpacity={0.05} />
        <Path
          d={linea}
          stroke="#FFFFFF"
          strokeOpacity={0.22}
          strokeWidth={2}
          fill="none"
          vectorEffect="non-scaling-stroke"
        />
        <G clipPath={`url(#h${id})`}>
          <Path d={d} fill={`url(#r${id})`} />
          <Path
            d={linea}
            stroke={a}
            strokeOpacity={0.35}
            strokeWidth={8}
            fill="none"
            vectorEffect="non-scaling-stroke"
          />
          <Path
            d={linea}
            stroke={`url(#l${id})`}
            strokeWidth={3}
            fill="none"
            vectorEffect="non-scaling-stroke"
            strokeLinejoin="round"
          />
        </G>
        {hecho !== undefined && <Rect x={avance - 2} y={-4} width={4} height={ALTO + 4} fill={c.tinta} />}
      </Svg>
    </View>
  )
}
