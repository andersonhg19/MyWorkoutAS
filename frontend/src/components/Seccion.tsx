import React from 'react'

import { View } from 'react-native'

import { Texto } from './Texto'

/** Un título y lo suyo, sin marco: para ir dentro de un acordeón o de un panel. */
export const Seccion: React.FC<React.PropsWithChildren<{ titulo: string }>> = ({ titulo, children }) => (
  <View style={{ gap: 10 }}>
    <Texto tam="destacado" peso="fuerte" nivel={3}>
      {titulo}
    </Texto>
    {children}
  </View>
)
