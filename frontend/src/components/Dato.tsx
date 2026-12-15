import React from 'react'

import { View } from 'react-native'

import { useColores } from '@tema'

import { Texto } from './Texto'

interface Props {
  rotulo: string
  valor: string
  unidad?: string
  tam: number
  tamRotulo: number
}

export const Dato: React.FC<Props> = ({ rotulo, valor, unidad, tam, tamRotulo }) => {
  const c = useColores()
  return (
    <View style={{ flex: 1 }}>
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
