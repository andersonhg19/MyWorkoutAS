import React from 'react'

import { View } from 'react-native'

import { RADIO, Tam, useColores } from '@tema'

import { Texto } from './Texto'

interface Props {
  rotulo: string
  valor: string
  unidad?: string
  tam?: Tam
  tamRotulo?: Tam
  /** Centrado, para ir dentro de un anillo. */
  centro?: boolean
  color?: string
  /** De a dos por fila. */
  dos?: boolean
  /** En una ficha con fondo, para las filas de datos. */
  ficha?: boolean
}

export const Dato: React.FC<Props> = ({
  rotulo,
  valor,
  unidad,
  tam = 'cifraS',
  tamRotulo = 'mini',
  centro,
  color,
  dos,
  ficha,
}) => {
  const c = useColores()
  return (
    <View
      style={[
        centro ? { alignItems: 'center' } : { flexGrow: 1, flexShrink: 1, flexBasis: ficha ? '30%' : dos ? '40%' : 0 },
        ficha && {
          backgroundColor: c.hundido,
          borderRadius: RADIO.control,
          paddingVertical: 10,
          paddingHorizontal: 12,
          borderWidth: 1,
          borderColor: c.borde,
        },
      ]}
    >
      <Texto tam={tamRotulo} color={c.tinta2} numberOfLines={dos ? 2 : 1}>
        {rotulo}
      </Texto>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
        <Texto tam={tam} peso="cifra" color={color}>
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
