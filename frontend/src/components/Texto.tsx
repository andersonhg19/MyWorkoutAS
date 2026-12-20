import React from 'react'

import { Text, TextProps } from 'react-native'

import { FUENTE, Tam, aTam, useColores } from '@tema'

interface Props extends TextProps {
  /** De la escala común; un número solo para dibujos que calculan su tamaño. */
  tam?: Tam
  peso?: keyof typeof FUENTE
  color?: string
  /** Es un título: 1 la pantalla, 2 un panel, 3 algo dentro. El lector de pantalla salta entre ellos. */
  nivel?: 1 | 2 | 3
}

export const Texto: React.FC<Props> = ({ tam: pedido = 'texto', peso = 'texto', color, nivel, style, ...resto }) => {
  const c = useColores()
  const tam = aTam(pedido)
  const titulo = nivel ? { role: 'heading' as const, 'aria-level': nivel } : null
  return (
    <Text
      {...titulo}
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
