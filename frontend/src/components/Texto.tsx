import React from 'react'

import { Text, TextProps } from 'react-native'

import { FUENTE, useColores } from '@tema'

interface Props extends TextProps {
  tam?: number
  peso?: keyof typeof FUENTE
  color?: string
}

export const Texto: React.FC<Props> = ({ tam = 17, peso = 'texto', color, style, ...resto }) => {
  const c = useColores()
  return (
    <Text
      {...resto}
      style={[
        {
          color: color ?? c.tinta,
          fontFamily: FUENTE[peso],
          fontSize: tam,
          lineHeight: Math.round(tam * (peso === 'cifra' ? 1.05 : 1.35)),
        },
        peso === 'cifra' && { fontVariant: ['tabular-nums'] },
        style,
      ]}
    />
  )
}
