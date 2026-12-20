import React from 'react'

import { View } from 'react-native'

import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  Rect,
  Stop,
  Text as SvgTexto,
} from 'react-native-svg'

import type { ClaveMedida } from '@logica/cuerpo'
import { FUENTE, useColores } from '@tema'

export interface Marca {
  clave: ClaveMedida
  nombre: string
  valor?: string
  cambio?: string
  /** Bajó (verde), subió (naranja) o sin cambio. */
  sentido?: 'baja' | 'sube' | 'igual'
}

/** Dónde toca cada medida en la figura (x, y) y a qué lado va su etiqueta. */
const PUNTOS: Record<ClaveMedida, { x: number; y: number; lado: 'izq' | 'der' }> = {
  cuelloCm: { x: 200, y: 112, lado: 'der' },
  pechoCm: { x: 200, y: 168, lado: 'izq' },
  brazoCm: { x: 272, y: 190, lado: 'der' },
  cinturaCm: { x: 200, y: 232, lado: 'izq' },
  caderaCm: { x: 200, y: 282, lado: 'der' },
  musloCm: { x: 176, y: 340, lado: 'izq' },
  pantorrillaCm: { x: 222, y: 448, lado: 'der' },
}
const ORDEN_Y: ClaveMedida[] = ['cuelloCm', 'pechoCm', 'brazoCm', 'cinturaCm', 'caderaCm', 'musloCm', 'pantorrillaCm']

/** Silueta de frente, neutra, con una línea a cada medida y su valor. */
export const FiguraCuerpo: React.FC<{ marcas: Marca[]; descripcion: string }> = ({ marcas, descripcion }) => {
  const c = useColores()
  const color = (s?: Marca['sentido']) => (s === 'baja' ? c.recuperar : s === 'sube' ? c.accion : c.tinta2)
  const porClave = new Map(marcas.map((m) => [m.clave, m]))
  return (
    <View accessibilityRole="image" accessibilityLabel={descripcion} style={{ width: '100%', aspectRatio: 400 / 520 }}>
      <Svg width="100%" height="100%" viewBox="0 0 400 520">
        <Defs>
          <LinearGradient id="cuerpo" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={c.degradado2[0]} stopOpacity={0.9} />
            <Stop offset="1" stopColor={c.degradado2[1]} stopOpacity={0.7} />
          </LinearGradient>
        </Defs>
        <G opacity={0.95}>
          <Circle cx={200} cy={62} r={38} fill="url(#cuerpo)" />
          <Rect x={186} y={96} width={28} height={22} rx={8} fill="url(#cuerpo)" />
          <Path
            d="M140 128 Q200 112 260 128 L272 150 Q290 200 292 250 L278 252 Q270 210 258 180 L254 240 Q262 270 258 300 L142 300 Q138 270 146 240 L142 180 Q130 210 122 252 L108 250 Q110 200 128 150 Z"
            fill="url(#cuerpo)"
          />
          <Path
            d="M144 298 L256 298 L250 380 Q246 430 242 500 L212 500 L204 330 L196 330 L188 500 L158 500 Q154 430 150 380 Z"
            fill="url(#cuerpo)"
          />
          <Ellipse cx={115} cy={262} rx={10} ry={13} fill="url(#cuerpo)" />
          <Ellipse cx={285} cy={262} rx={10} ry={13} fill="url(#cuerpo)" />
        </G>
        {ORDEN_Y.map((clave) => {
          const m = porClave.get(clave)
          const p = PUNTOS[clave]
          if (!m) return null
          const xt = p.lado === 'izq' ? 8 : 392
          const ancla = p.lado === 'izq' ? 'start' : 'end'
          const xl = p.lado === 'izq' ? 96 : 304
          return (
            <G key={clave}>
              <Line x1={p.x} y1={p.y} x2={xl} y2={p.y} stroke={c.tinta2} strokeWidth={1.5} strokeDasharray="3 4" />
              <Circle cx={p.x} cy={p.y} r={5} fill={c.tinta} />
              <SvgTexto x={xt} y={p.y - 8} fill={c.tinta2} fontFamily={FUENTE.texto} fontSize={18} textAnchor={ancla}>
                {m.nombre}
              </SvgTexto>
              <SvgTexto x={xt} y={p.y + 14} fill={c.tinta} fontFamily={FUENTE.fuerte} fontSize={21} textAnchor={ancla}>
                {m.valor ?? '—'}
              </SvgTexto>
              {m.cambio && (
                <SvgTexto
                  x={xt}
                  y={p.y + 34}
                  fill={color(m.sentido)}
                  fontFamily={FUENTE.texto}
                  fontSize={18}
                  textAnchor={ancla}
                >
                  {m.cambio}
                </SvgTexto>
              )}
            </G>
          )
        })}
      </Svg>
    </View>
  )
}
