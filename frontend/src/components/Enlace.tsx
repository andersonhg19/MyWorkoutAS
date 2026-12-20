import React from 'react'

import { Linking, Pressable } from 'react-native'

import { useColores } from '@tema'

import { Texto } from './Texto'

/** Una fuente o página de afuera: se anuncia como enlace, no como botón. */
export const Enlace: React.FC<{ texto: string; url: string }> = ({ texto, url }) => {
  const c = useColores()
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={texto}
      onPress={() => void Linking.openURL(url)}
      style={{ minHeight: 44, justifyContent: 'center' }}
    >
      <Texto tam="nota" color={c.accion} style={{ textDecorationLine: 'underline' }}>
        {texto}
      </Texto>
    </Pressable>
  )
}
