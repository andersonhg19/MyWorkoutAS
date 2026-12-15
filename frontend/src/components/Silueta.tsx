import React, { useId, useMemo } from 'react'

import { View } from 'react-native'

import Svg, { ClipPath, Defs, Path, Rect } from 'react-native-svg'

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

interface Props {
  escalones: Escalon[]
  total: number
  /** Segundos ya recorridos; lo que falta se ve apagado. */
  hecho?: number
  alto?: number
  descripcion: string
}

export const Silueta: React.FC<Props> = ({ escalones, total, hecho, alto = 80, descripcion }) => {
  const c = useColores()
  const id = useId()
  const d = useMemo(() => trazo(escalones, total), [escalones, total])
  const avance = hecho === undefined ? ANCHO : Math.min(1, hecho / total) * ANCHO
  return (
    <View accessibilityRole="image" accessibilityLabel={descripcion} style={{ height: alto, width: '100%' }}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${ANCHO} ${ALTO}`} preserveAspectRatio="none">
        <Defs>
          <ClipPath id={id}>
            <Rect x={0} y={0} width={avance} height={ALTO} />
          </ClipPath>
        </Defs>
        <Path d={d} fill={c.linea} fillOpacity={0.45} />
        <Path d={d} fill={c.accion} clipPath={`url(#${id})`} />
        {hecho !== undefined && <Rect x={avance - 2} y={0} width={4} height={ALTO} fill={c.tinta} />}
      </Svg>
    </View>
  )
}
