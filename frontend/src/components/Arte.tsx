/* Portadas de las tarjetas: fotos atléticas reales, como FitShow y Apple Fitness. */
import React, { useId } from 'react'

import { Image, ImageSourcePropType, StyleSheet, View } from 'react-native'

import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'

import { useSexo } from '@contextos/Cuenta'

export type TipoArte = 'caminar' | 'cuesta' | 'correr' | 'tabata' | 'fuerza' | 'movilidad' | 'cardio' | 'meta'

/** Pares de color de cada tipo: siempre con texto blanco encima y una capa oscura abajo. */
export const COLORES_ARTE: Record<TipoArte, [string, string]> = {
  caminar: ['#7CFF4F', '#16C784'],
  cuesta: ['#2EC7E6', '#16C784'],
  correr: ['#B8FF2E', '#16C784'],
  tabata: ['#FF5A36', '#FFB020'],
  fuerza: ['#2EC7E6', '#3B82F6'],
  movilidad: ['#8B7CFF', '#2EC7E6'],
  cardio: ['#FFB020', '#FF5A36'],
  meta: ['#16C784', '#2EC7E6'],
}

/* Fotos reales (CC0 de StockSnap, ver assets/fotos/CREDITOS.md). Varias por tipo: cada plan elige la suya
   por su nombre, así dos tarjetas seguidas no repiten imagen. */
const FOTOS: Record<string, [string, ImageSourcePropType][]> = {
  caminar: [
    ['caminar-0', require('../../assets/fotos/caminar-0.webp')],
    ['caminar-1', require('../../assets/fotos/caminar-1.webp')],
    ['caminar-2', require('../../assets/fotos/caminar-2.webp')],
  ],
  cardio: [
    ['cardio-0', require('../../assets/fotos/cardio-0.webp')],
    ['cardio-1', require('../../assets/fotos/cardio-1.webp')],
  ],
  comida: [
    ['comida-0', require('../../assets/fotos/comida-0.webp')],
    ['comida-1', require('../../assets/fotos/comida-1.webp')],
    ['comida-2', require('../../assets/fotos/comida-2.webp')],
  ],
  correr: [
    ['correr-0', require('../../assets/fotos/correr-0.webp')],
    ['correr-1', require('../../assets/fotos/correr-1.webp')],
    ['correr-2', require('../../assets/fotos/correr-2.webp')],
    ['correr-3', require('../../assets/fotos/correr-3.webp')],
    ['correr-4', require('../../assets/fotos/correr-4.webp')],
  ],
  cuesta: [
    ['cuesta-0', require('../../assets/fotos/cuesta-0.webp')],
    ['cuesta-1', require('../../assets/fotos/cuesta-1.webp')],
  ],
  fuerza: [
    ['fuerza-0', require('../../assets/fotos/fuerza-0.webp')],
    ['fuerza-1', require('../../assets/fotos/fuerza-1.webp')],
    ['fuerza-2', require('../../assets/fotos/fuerza-2.webp')],
    ['fuerza-3', require('../../assets/fotos/fuerza-3.webp')],
    ['fuerza-4', require('../../assets/fotos/fuerza-4.webp')],
  ],
  juntos: [
    ['juntos-0', require('../../assets/fotos/juntos-0.webp')],
    ['juntos-1', require('../../assets/fotos/juntos-1.webp')],
  ],
  meta: [
    ['meta-0', require('../../assets/fotos/meta-0.webp')],
    ['meta-1', require('../../assets/fotos/meta-1.webp')],
  ],
  movilidad: [
    ['movilidad-0', require('../../assets/fotos/movilidad-0.webp')],
    ['movilidad-1', require('../../assets/fotos/movilidad-1.webp')],
    ['movilidad-2', require('../../assets/fotos/movilidad-2.webp')],
    ['movilidad-3', require('../../assets/fotos/movilidad-3.webp')],
    ['movilidad-4', require('../../assets/fotos/movilidad-4.webp')],
  ],
  tabata: [
    ['tabata-0', require('../../assets/fotos/tabata-0.webp')],
    ['tabata-1', require('../../assets/fotos/tabata-1.webp')],
    ['tabata-2', require('../../assets/fotos/tabata-2.webp')],
  ],
}

export type GrupoFoto = TipoArte | 'comida' | 'juntos'

/** La portada de un plan de la cinta: correr, cuestas o caminar. */
export const grupoDePlan = (p: { usaCarrera?: boolean; tipo?: string; nombre: string }): TipoArte =>
  p.usaCarrera || p.tipo === 'correr' ? 'correr' : /cuesta|montaña|12-3-30/i.test(p.nombre) ? 'cuesta' : 'caminar'

const hash = (s: string) => [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7)

/* Quién sale en cada foto: si la app la usa una mujer, ve mujeres entrenando; si un hombre, hombres. */
const MUJER = new Set([
  'caminar-1',
  'cardio-1',
  'correr-1',
  'correr-2',
  'fuerza-1',
  'movilidad-0',
  'movilidad-2',
  'movilidad-3',
  'movilidad-4',
  'tabata-1',
  'tabata-2',
])
const HOMBRE = new Set([
  'caminar-0',
  'correr-0',
  'correr-3',
  'correr-4',
  'cuesta-1',
  'fuerza-0',
  'fuerza-2',
  'fuerza-3',
  'fuerza-4',
  'movilidad-1',
  'tabata-0',
])

/** La foto de un grupo; la misma semilla da siempre la misma. Con `sexo`, prefiere fotos de alguien como tú. */
export const fotoDe = (grupo: GrupoFoto, semilla = '', sexo?: 'M' | 'F' | 'X'): ImageSourcePropType => {
  const todas =
    grupo === 'caminar' ? [...FOTOS.caminar, ...FOTOS.cardio, ...FOTOS.juntos] : (FOTOS[grupo] ?? FOTOS.caminar)
  const otro = sexo === 'F' ? HOMBRE : sexo === 'M' ? MUJER : null
  const mias = otro ? todas.filter(([n]) => !otro.has(n)) : todas
  const lista = mias.length ? mias : todas
  return lista[hash(semilla) % lista.length][1]
}

/** Llena a su padre con una foto del tipo, un velo de su color y sombra abajo para que el texto se lea. */
export const Arte: React.FC<{
  tipo: GrupoFoto
  radio?: number
  sombra?: boolean
  semilla?: string
  /** Oscurece toda la foto (0 a 1) cuando hay texto arriba y abajo. */
  velo?: number
}> = ({ tipo, radio = 0, sombra = true, semilla, velo = 0 }) => {
  const id = useId().replace(/:/g, '')
  const sexo = useSexo()
  const [a] = COLORES_ARTE[tipo as TipoArte] ?? COLORES_ARTE.meta
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radio, overflow: 'hidden' }]}>
      <Image
        source={fotoDe(tipo, semilla ?? tipo, sexo)}
        resizeMode="cover"
        style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
      />
      <Svg width="100%" height="100%" viewBox="0 0 400 220" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={`f${id}`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={a} stopOpacity={0.35} />
            <Stop offset="0.6" stopColor={a} stopOpacity={0} />
          </LinearGradient>
          <LinearGradient id={`s${id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0.25" stopColor="#050607" stopOpacity={0} />
            <Stop offset="1" stopColor="#050607" stopOpacity={0.85} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={400} height={220} fill={`url(#f${id})`} />
        {velo > 0 && <Rect x={0} y={0} width={400} height={220} fill="#050607" fillOpacity={velo} />}
        {sombra && <Rect x={0} y={0} width={400} height={220} fill={`url(#s${id})`} />}
      </Svg>
    </View>
  )
}
