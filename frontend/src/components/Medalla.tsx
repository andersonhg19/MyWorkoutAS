/* Una medalla con volumen, como los premios del reloj: forma por familia, brillo arriba y la cifra en el centro.
   Sin ganar, se ve apagada y con el número del próximo escalón. */
import React, { useId } from 'react'

import Svg, {
  Circle,
  Defs,
  G,
  LinearGradient,
  Path,
  Polygon,
  RadialGradient,
  Stop,
  Text as SvgText,
} from 'react-native-svg'

import type { Forma } from '@logica/logros'
import { FUENTE } from '@tema'

const puntos = (lados: number, r: number, giro: number) =>
  Array.from({ length: lados }, (_, i) => {
    const a = giro + (i * 2 * Math.PI) / lados
    return `${(60 + r * Math.cos(a)).toFixed(1)},${(60 + r * Math.sin(a)).toFixed(1)}`
  }).join(' ')

const ESCUDO = 'M60 5 L109 21 V58 C109 88 87 106 60 116 C33 106 11 88 11 58 V21 Z'

const Figura: React.FC<{ forma: Forma; fill: string; stroke?: string; ancho?: number }> = ({ forma, ...p }) => {
  const trazo = { fill: p.fill, stroke: p.stroke, strokeWidth: p.ancho }
  switch (forma) {
    case 'hexagono':
      return <Polygon points={puntos(6, 56, -Math.PI / 2)} {...trazo} />
    case 'octogono':
      return <Polygon points={puntos(8, 56, Math.PI / 8)} {...trazo} />
    case 'escudo':
      return <Path d={ESCUDO} {...trazo} />
    default:
      return <Circle cx={60} cy={60} r={55} {...trazo} />
  }
}

export const Medalla: React.FC<{
  forma: Forma
  colores: [string, string]
  cifra: string
  unidad?: string
  ganada: boolean
  tam?: number
  descripcion: string
}> = ({ forma, colores, cifra, unidad, ganada, tam = 96, descripcion }) => {
  const id = useId().replace(/:/g, '')
  const [a, b] = ganada ? colores : ['#3A3F44', '#1E2124']
  const tinta = ganada ? '#FFFFFF' : '#8A9196'
  return (
    <Svg width={tam} height={tam} viewBox="0 0 120 120" accessibilityLabel={descripcion} role="img">
      <Defs>
        <LinearGradient id={`m${id}`} x1="0" y1="0" x2="0.4" y2="1">
          <Stop offset="0" stopColor={a} />
          <Stop offset="1" stopColor={b} />
        </LinearGradient>
        <LinearGradient id={`i${id}`} x1="0" y1="1" x2="0.3" y2="0">
          <Stop offset="0" stopColor={a} />
          <Stop offset="1" stopColor={b} />
        </LinearGradient>
        <RadialGradient id={`b${id}`} cx="0.35" cy="0.2" r="0.6">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={ganada ? 0.55 : 0.12} />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <G>
        <Figura forma={forma} fill={`url(#m${id})`} stroke={ganada ? 'rgba(255,255,255,0.35)' : '#4A5055'} ancho={2} />
        <G transform="translate(60 60) scale(0.8) translate(-60 -60)">
          <Figura forma={forma} fill={`url(#i${id})`} stroke="rgba(0,0,0,0.25)" ancho={2.5} />
        </G>
        <Figura forma={forma} fill={`url(#b${id})`} />
        <SvgText
          x={60}
          y={unidad ? 66 : 74}
          textAnchor="middle"
          fontFamily={FUENTE.cifra}
          fontSize={cifra.length > 3 ? 30 : 40}
          fill={tinta}
          stroke="rgba(0,0,0,0.25)"
          strokeWidth={0.8}
        >
          {cifra}
        </SvgText>
        {unidad ? (
          <SvgText x={60} y={86} textAnchor="middle" fontFamily={FUENTE.fuerte} fontSize={14} fill={tinta}>
            {unidad.toUpperCase()}
          </SvgText>
        ) : null}
      </G>
    </Svg>
  )
}
