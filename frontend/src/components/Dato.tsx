import React from 'react'

import { View } from 'react-native'

import { RADIO, useColores } from '@tema'

import { Texto } from './Texto'

interface Props {
  rotulo: string
  valor: string
  unidad?: string
  tam: number
  tamRotulo: number
  /** Centrado, para ir dentro de un anillo. */
  centro?: boolean
  /** En una ficha con fondo, para las filas de datos. */
  ficha?: boolean
}

export const Dato: React.FC<Props> = ({ rotulo, valor, unidad, tam, tamRotulo, centro, ficha }) => {
  const c = useColores()
  return (
    <View
      style={[
        centro ? { alignItems: 'center' } : { flex: 1 },
        ficha && {
          backgroundColor: c.superficie,
          borderRadius: RADIO.control,
          paddingVertical: 10,
          paddingHorizontal: 12,
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.07)',
        },
      ]}
    >
      <Texto tam={tamRotulo} color={c.tinta2} numberOfLines={1}>
        {rotulo}
      </Texto>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
        <Texto tam={tam} peso="cifra">
          {valor}
        </Texto>
        {unidad !== undefined && (
          <Texto tam={tamRotulo} color={c.tinta2}>
            {unidad}
          </Texto>
        )}
      </View>
    </View>
  )
}
