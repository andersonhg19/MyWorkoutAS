/* Ilustraciones de fondo para las tarjetas: un degradado y formas por tipo de entreno, como las portadas de FitShow.
   SVG puro: nítido en cualquier pantalla y sin descargar imágenes. */
import React, { useId } from 'react'

import { StyleSheet, View } from 'react-native'

import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg'

export type TipoArte = 'caminar' | 'cuesta' | 'correr' | 'tabata' | 'fuerza' | 'movilidad' | 'cardio' | 'meta'

/** Pares de color de cada tipo: siempre con texto blanco encima y una capa oscura abajo. */
export const COLORES_ARTE: Record<TipoArte, [string, string]> = {
  caminar: ['#FF8A00', '#FF4D4D'],
  cuesta: ['#7C5CFF', '#2EC7E6'],
  correr: ['#FF2E63', '#FF8A00'],
  tabata: ['#FF2E63', '#7C5CFF'],
  fuerza: ['#14B87A', '#2EC7E6'],
  movilidad: ['#3B82F6', '#A855F7'],
  cardio: ['#F97316', '#EAB308'],
  meta: ['#7C5CFF', '#FF2E63'],
}

const B = 'rgba(255,255,255,'

const Formas: React.FC<{ tipo: TipoArte }> = ({ tipo }) => {
  switch (tipo) {
    case 'cuesta':
      return (
        <G>
          <Circle cx={320} cy={60} r={34} fill={`${B}0.35)`} />
          <Path d="M0 220 L110 90 L170 150 L250 60 L400 200 L400 220 Z" fill={`${B}0.18)`} />
          <Path d="M0 220 L80 150 L150 190 L260 110 L400 220 Z" fill={`${B}0.22)`} />
          <Path d="M250 60 L272 86 L258 82 L246 96 L236 78 Z" fill={`${B}0.5)`} />
        </G>
      )
    case 'correr':
      return (
        <G>
          {[0, 1, 2, 3].map((i) => (
            <Path
              key={i}
              d={`M-20 ${230 - i * 26} Q200 ${150 - i * 30} 420 ${90 - i * 34}`}
              stroke={`${B}0.22)`}
              strokeWidth={10}
              fill="none"
            />
          ))}
          <Path d="M300 40 h70 M320 62 h50 M340 84 h30" stroke={`${B}0.45)`} strokeWidth={6} strokeLinecap="round" />
        </G>
      )
    case 'tabata':
      return (
        <G>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <Rect
              key={i}
              x={20 + i * 46}
              y={200 - (i % 2 ? 60 : 120)}
              width={30}
              height={i % 2 ? 60 : 120}
              rx={8}
              fill={`${B}${i % 2 ? 0.14 : 0.24})`}
            />
          ))}
          <Path d="M330 30 l-24 44 h20 l-12 40 l36 -54 h-22 l14 -30 z" fill={`${B}0.5)`} />
        </G>
      )
    case 'fuerza':
      return (
        <G transform="rotate(-18 280 110)">
          <Rect x={190} y={100} width={180} height={18} rx={9} fill={`${B}0.35)`} />
          <Rect x={200} y={58} width={34} height={102} rx={10} fill={`${B}0.28)`} />
          <Rect x={326} y={58} width={34} height={102} rx={10} fill={`${B}0.28)`} />
          <Circle cx={60} cy={60} r={90} fill={`${B}0.1)`} />
        </G>
      )
    case 'movilidad':
      return (
        <G>
          {[0, 1, 2].map((i) => (
            <Path
              key={i}
              d={`M0 ${120 + i * 30} C100 ${70 + i * 30} 200 ${170 + i * 30} 400 ${100 + i * 30}`}
              stroke={`${B}${0.3 - i * 0.07})`}
              strokeWidth={14}
              fill="none"
              strokeLinecap="round"
            />
          ))}
          <Circle cx={330} cy={50} r={26} fill={`${B}0.35)`} />
        </G>
      )
    case 'cardio':
      return (
        <G>
          <Path
            d="M0 130 h120 l20 -50 l30 100 l26 -70 l18 20 h186"
            stroke={`${B}0.45)`}
            strokeWidth={8}
            fill="none"
            strokeLinejoin="round"
          />
          <Path
            d="M320 40 c-14 -18 -44 -6 -36 18 c6 18 36 34 36 34 s30 -16 36 -34 c8 -24 -22 -36 -36 -18 z"
            fill={`${B}0.4)`}
          />
        </G>
      )
    case 'meta':
      return (
        <G>
          {[90, 64, 38].map((r, i) => (
            <Circle key={r} cx={320} cy={100} r={r} stroke={`${B}${0.18 + i * 0.1})`} strokeWidth={14} fill="none" />
          ))}
          <Circle cx={320} cy={100} r={12} fill={`${B}0.6)`} />
        </G>
      )
    default:
      return (
        <G>
          <Circle cx={330} cy={50} r={40} fill={`${B}0.3)`} />
          <Path d="M0 180 C120 150 260 210 400 160 L400 220 L0 220 Z" fill={`${B}0.2)`} />
          {[0, 1, 2, 3, 4].map((i) => (
            <Path
              key={i}
              d={`M${40 + i * 70} ${150 - (i % 2) * 14} q10 -12 22 0`}
              stroke={`${B}0.35)`}
              strokeWidth={6}
              fill="none"
              strokeLinecap="round"
            />
          ))}
        </G>
      )
  }
}

/** Llena a su padre con el arte del tipo y oscurece abajo para que el texto se lea. */
export const Arte: React.FC<{ tipo: TipoArte; radio?: number; sombra?: boolean }> = ({
  tipo,
  radio = 0,
  sombra = true,
}) => {
  const id = useId().replace(/:/g, '')
  const [a, b] = COLORES_ARTE[tipo]
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radio, overflow: 'hidden' }]}>
      <Svg width="100%" height="100%" viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id={`f${id}`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={a} />
            <Stop offset="1" stopColor={b} />
          </LinearGradient>
          <LinearGradient id={`s${id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0.35" stopColor="#0A0A12" stopOpacity={0} />
            <Stop offset="1" stopColor="#0A0A12" stopOpacity={0.75} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={400} height={220} fill={`url(#f${id})`} />
        <Formas tipo={tipo} />
        {sombra && <Rect x={0} y={0} width={400} height={220} fill={`url(#s${id})`} />}
      </Svg>
    </View>
  )
}
