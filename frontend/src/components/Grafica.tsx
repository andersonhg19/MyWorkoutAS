import React, { useId } from 'react'

import { View } from 'react-native'

import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop, Text as SvgTexto } from 'react-native-svg'

import { FUENTE, useColores } from '@tema'

export interface Punto {
  fecha: string
  valor: number
}

const ANCHO = 600
const ALTO = 220
const M = { izq: 60, der: 16, arr: 24, aba: 28 }

const dia = (f: string) => new Date(`${f}T12:00:00`).getTime()

/** Escala con márgenes redondos, para que una línea casi plana no parezca una montaña. */
export const escala = (valores: number[], meta?: number): { min: number; max: number } => {
  const todos = meta === undefined ? valores : [...valores, meta]
  const min = Math.min(...todos)
  const max = Math.max(...todos)
  const aire = Math.max(1, (max - min) * 0.15)
  return { min: Math.floor(min - aire), max: Math.ceil(max + aire) }
}

export const trazoDe = (puntos: Punto[], min: number, max: number): string => {
  if (!puntos.length) return ''
  const t0 = dia(puntos[0].fecha)
  const t1 = Math.max(t0 + 1, dia(puntos[puntos.length - 1].fecha))
  const x = (f: string) => M.izq + ((dia(f) - t0) / (t1 - t0)) * (ANCHO - M.izq - M.der)
  const y = (v: number) => M.arr + (1 - (v - min) / (max - min)) * (ALTO - M.arr - M.aba)
  return puntos.map((p, n) => `${n ? 'L' : 'M'}${x(p.fecha).toFixed(1)} ${y(p.valor).toFixed(1)}`).join('')
}

interface Props {
  puntos: Punto[]
  unidad: string
  meta?: number
  descripcion: string
}

/** Línea del peso con degradado debajo y, si hay, la meta punteada. */
export const Grafica: React.FC<Props> = ({ puntos, unidad, meta, descripcion }) => {
  const c = useColores()
  const id = useId().replace(/:/g, '')
  if (puntos.length === 0) return null
  const { min, max } = escala(
    puntos.map((p) => p.valor),
    meta,
  )
  const y = (v: number) => M.arr + (1 - (v - min) / (max - min)) * (ALTO - M.arr - M.aba)
  const linea = trazoDe(puntos.length === 1 ? [puntos[0], { ...puntos[0] }] : puntos, min, max)
  const ultimo = linea.split(/[ML]/).filter(Boolean).pop()?.split(' ').map(Number) ?? [0, 0]
  const relleno = `${linea}L${ultimo[0]} ${ALTO - M.aba}L${M.izq} ${ALTO - M.aba}Z`
  const marcas = [min, (min + max) / 2, max]
  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={descripcion}
      style={{ width: '100%', aspectRatio: ANCHO / ALTO }}
    >
      <Svg width="100%" height="100%" viewBox={`0 0 ${ANCHO} ${ALTO}`}>
        <Defs>
          <LinearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={c.degradado[1]} stopOpacity={0.45} />
            <Stop offset="1" stopColor={c.degradado[1]} stopOpacity={0} />
          </LinearGradient>
          <LinearGradient id={`l${id}`} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={c.degradado[0]} />
            <Stop offset="1" stopColor={c.degradado[1]} />
          </LinearGradient>
        </Defs>
        {marcas.map((v) => (
          <React.Fragment key={v}>
            <Line x1={M.izq} x2={ANCHO - M.der} y1={y(v)} y2={y(v)} stroke={c.linea} strokeWidth={1} opacity={0.5} />
            <SvgTexto
              x={M.izq - 8}
              y={y(v) + 8}
              fill={c.tinta2}
              fontFamily={FUENTE.texto}
              fontSize={25}
              textAnchor="end"
            >
              {Math.round(v)}
            </SvgTexto>
          </React.Fragment>
        ))}
        {meta !== undefined && (
          <>
            <Line
              x1={M.izq}
              x2={ANCHO - M.der}
              y1={y(meta)}
              y2={y(meta)}
              stroke={c.recuperar}
              strokeWidth={2}
              strokeDasharray="8 6"
            />
            <SvgTexto
              x={ANCHO - M.der}
              y={y(meta) - 6}
              fill={c.recuperar}
              fontFamily={FUENTE.texto}
              fontSize={25}
              textAnchor="end"
            >
              {`Meta ${meta} ${unidad}`}
            </SvgTexto>
          </>
        )}
        <Path d={relleno} fill={`url(#g${id})`} />
        <Path d={linea} stroke={`url(#l${id})`} strokeWidth={4} fill="none" strokeLinejoin="round" />
        <Circle cx={ultimo[0]} cy={ultimo[1]} r={7} fill={c.degradado[1]} stroke={c.tinta} strokeWidth={2} />
      </Svg>
    </View>
  )
}
