import React from 'react'

import { View } from 'react-native'

import { useColores } from '@tema'

import { Degradado } from './Degradado'
import { Texto } from './Texto'

const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

/** Los 7 días como en Duolingo: lleno si entrenó, con borde el de hoy, apagado lo que falta. */
export const SemanaPuntos: React.FC<{ minutos: number[]; hoy: number }> = ({ minutos, hoy }) => {
  const c = useColores()
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      {DIAS.map((d, n) => {
        const hecho = (minutos[n] ?? 0) > 0
        const esHoy = n === hoy
        return (
          <View
            key={d}
            style={{ alignItems: 'center', gap: 4 }}
            accessibilityLabel={`${d}: ${hecho ? `${minutos[n]} min` : 'sin entreno'}`}
          >
            <View
              style={{
                width: 38,
                height: 38,
                borderRadius: 19,
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                backgroundColor: hecho ? 'transparent' : 'rgba(255,255,255,0.12)',
                borderWidth: esHoy ? 2 : 0,
                borderColor: '#FFFFFF',
              }}
            >
              {hecho && <Degradado colores={['#C6FF3D', '#22D88B']} radio={19} />}
              <Texto tam={hecho ? 18 : 14} peso="fuerte" color={hecho ? '#24130A' : 'rgba(255,255,255,0.75)'}>
                {hecho ? '✓' : d}
              </Texto>
            </View>
            {hecho && (
              <Texto tam={11} color={c.tinta}>
                {`${minutos[n]}′`}
              </Texto>
            )}
          </View>
        )
      })}
    </View>
  )
}
