import React from 'react'

import { View } from 'react-native'

import { useColores } from '@tema'

import { Anillo } from './Anillo'
import { Texto } from './Texto'

export interface UnAnillo {
  nombre: string
  /** Lo hecho y la meta, ya con su unidad: "120 / 300 kcal". */
  texto: string
  parte: number
  colores: [string, string]
}

/** Colores de los anillos, como los de actividad del reloj; el cuarto es para la distancia. */
export const COLORES_ANILLOS: [string, string][] = [
  ['#FA114F', '#FF5C8A'],
  ['#8BE42B', '#C6FF3D'],
  ['#1EC8EF', '#5CF5F5'],
  ['#FF9F0A', '#FFD60A'],
]

/** Anillos concéntricos, uno por meta, con lo de adentro en el centro y la leyenda al lado o debajo. */
export const Anillos: React.FC<{
  anillos: UnAnillo[]
  tam: number
  leyenda?: 'lado' | 'abajo'
  children?: React.ReactNode
}> = ({ anillos, tam, leyenda = 'abajo', children }) => {
  const c = useColores()
  const grosor = Math.max(10, Math.round(tam / 13))
  const paso = grosor + 4
  return (
    <View style={{ flexDirection: leyenda === 'lado' ? 'row' : 'column', alignItems: 'center', gap: 16 }}>
      <View style={{ width: tam, height: tam }}>
        {anillos.map((a, i) => (
          <View key={a.nombre} style={{ position: 'absolute', left: i * paso, top: i * paso }} pointerEvents="none">
            <Anillo
              parte={a.parte}
              tam={tam - 2 * i * paso}
              grosor={grosor}
              colores={a.colores}
              descripcion={`${a.nombre}: ${a.texto}`}
            />
          </View>
        ))}
        <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
          {children}
        </View>
      </View>
      <View
        style={{
          gap: 8,
          flexDirection: leyenda === 'lado' ? 'column' : 'row',
          flexWrap: 'wrap',
          justifyContent: 'center',
          flexShrink: 1,
        }}
      >
        {anillos.map((a) => (
          <View key={a.nombre} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: a.colores[0] }} />
            <View>
              <Texto tam={13} color={c.tinta2}>
                {a.nombre}
              </Texto>
              <Texto tam={17} peso="fuerte" color={a.colores[0]}>
                {a.texto}
              </Texto>
            </View>
          </View>
        ))}
      </View>
    </View>
  )
}
