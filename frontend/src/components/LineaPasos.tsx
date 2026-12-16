import React from 'react'

import { View } from 'react-native'

import { useColores } from '@tema'

import { Degradado } from './Degradado'

export interface Tramo {
  seg: number
  tipo: 'calentar' | 'trabajo' | 'pausa' | 'enfriar'
}

/**
 * La línea de tiempo del entreno, partida en tramos como la de Peloton o Apple Fitness+: lo hecho se llena, el
 * tramo actual se ve más alto y el color dice si toca esfuerzo, descanso o calentar.
 */
export const LineaPasos: React.FC<{ tramos: Tramo[]; segundos: number; alto?: number }> = ({
  tramos,
  segundos,
  alto = 10,
}) => {
  const c = useColores()
  const total = tramos.reduce((a, t) => a + t.seg, 0) || 1
  let antes = 0
  const color = (t: Tramo['tipo']): [string, string] =>
    t === 'trabajo' ? c.degradado : t === 'pausa' ? [c.recuperar, c.recuperar] : c.degradado2
  return (
    <View
      style={{ flexDirection: 'row', gap: 2, alignItems: 'center', height: alto + 6 }}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: Math.round(total), now: Math.round(segundos) }}
    >
      {tramos.map((t, i) => {
        const desde = antes
        antes += t.seg
        const parte = Math.max(0, Math.min(1, (segundos - desde) / t.seg))
        const actual = segundos >= desde && segundos < antes
        return (
          <View
            key={i}
            style={{
              flex: t.seg,
              height: actual ? alto + 6 : alto,
              borderRadius: alto,
              overflow: 'hidden',
              backgroundColor: c.hundido,
              opacity: actual || parte === 1 ? 1 : 0.7,
            }}
          >
            {parte > 0 && (
              <View style={{ width: `${parte * 100}%`, height: '100%' }}>
                <Degradado colores={color(t.tipo)} />
              </View>
            )}
          </View>
        )
      })}
    </View>
  )
}
