import React from 'react'

import { View } from 'react-native'

import { useColores } from '@tema'

import { Aparecer } from './Aparecer'
import { Degradado } from './Degradado'
import { Icono } from './Icono'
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
            <Aparecer
              tras={n * 60}
              desde={hecho ? 10 : 0}
              style={{
                width: 38,
                height: 38,
                borderRadius: 19,
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                backgroundColor: hecho ? 'transparent' : c.hundido,
                borderWidth: esHoy ? 2 : 0,
                borderColor: c.tinta,
              }}
            >
              {hecho && <Degradado colores={c.degradado} radio={19} />}
              {hecho ? (
                <Icono nombre="check" color={c.sobreAccion} tam={20} />
              ) : (
                <Texto tam="nota" peso="fuerte" color={c.tinta2}>
                  {d}
                </Texto>
              )}
            </Aparecer>
            {hecho && (
              <Texto tam="mini" color={c.tinta}>
                {`${minutos[n]}′`}
              </Texto>
            )}
          </View>
        )
      })}
    </View>
  )
}
