import React from 'react'

import { View } from 'react-native'

import Svg, { Path } from 'react-native-svg'

import { useT } from '@contextos/Idioma'
import { useColores } from '@tema'

import { Texto } from './Texto'

const PASO = 100
const ALTO = 100
const TOPE_MIN = 60
const DIA_ACTIVO = 10

/** Un pico por día: más minutos, más alto, con techo a los 60. Un día sin entreno es un valle, no un hueco. */
export const pico = (dia: number, minutos: number): string => {
  if (minutos <= 0) return ''
  const alto = 18 + (Math.min(minutos, TOPE_MIN) / TOPE_MIN) * 78
  const x = dia * PASO
  return `M${x - 20} ${ALTO}L${x + PASO / 2} ${(ALTO - alto).toFixed(1)}L${x + PASO + 20} ${ALTO}Z`
}

interface Props {
  minutos: number[]
  /** 0 = lunes. */
  hoy: number
}
export const Cordillera: React.FC<Props> = ({ minutos, hoy }) => {
  const c = useColores()
  const t = useT()
  const letras = t('semana.letras', 'L M X J V S D').split(' ')
  const activos = minutos.filter((m) => m >= DIA_ACTIVO).length
  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={t('semana.dibujo', 'Semana: {dias} días activos y {min} minutos', {
        dias: activos,
        min: minutos.reduce((a, b) => a + b, 0),
      })}
    >
      <Svg width="100%" height={96} viewBox={`0 0 ${7 * PASO} ${ALTO}`} preserveAspectRatio="none">
        {minutos.map((m, d) => (
          <Path key={d} d={pico(d, m)} fill={d === hoy ? c.accion : c.linea} fillOpacity={d === hoy ? 1 : 0.75} />
        ))}
        <Path d={`M0 ${ALTO - 1}H${7 * PASO}`} stroke={c.linea} strokeWidth={2} />
      </Svg>
      <View style={{ flexDirection: 'row', paddingTop: 6 }}>
        {letras.map((letra, d) => (
          <Texto
            key={d}
            tam={15}
            peso={d === hoy ? 'fuerte' : 'texto'}
            color={d === hoy ? c.tinta : c.tinta2}
            style={{ flex: 1, textAlign: 'center' }}
          >
            {letra}
          </Texto>
        ))}
      </View>
    </View>
  )
}
