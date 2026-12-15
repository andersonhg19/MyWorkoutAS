import React from 'react'

import { Pressable, StyleProp, ViewStyle } from 'react-native'

import { RADIO, useColores } from '@tema'

import { Texto } from './Texto'

interface Props {
  texto: string
  alTocar: () => void
  clase?: 'principal' | 'normal' | 'plano'
  alto?: number
  tam?: number
  inactivo?: boolean
  etiqueta?: string
  elegido?: boolean
  style?: StyleProp<ViewStyle>
}

export const Boton: React.FC<Props> = ({
  texto,
  alTocar,
  clase = 'normal',
  alto = 52,
  tam = 18,
  inactivo,
  etiqueta,
  elegido,
  style,
}) => {
  const c = useColores()
  const fondo = { principal: c.accion, normal: c.hundido, plano: 'transparent' }[clase]
  const tinta = { principal: c.sobreAccion, normal: c.tinta, plano: c.accion }[clase]
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiqueta ?? texto}
      accessibilityState={{ disabled: !!inactivo, selected: elegido }}
      disabled={inactivo}
      onPress={alTocar}
      style={({ pressed }) => [
        {
          minHeight: alto,
          paddingHorizontal: 16,
          borderRadius: RADIO.control,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: fondo,
          borderWidth: elegido ? 2 : 0,
          borderColor: c.accion,
          opacity: inactivo ? 0.45 : pressed ? 0.75 : 1,
        },
        style,
      ]}
    >
      <Texto tam={tam} peso="fuerte" color={tinta} style={{ textAlign: 'center' }}>
        {texto}
      </Texto>
    </Pressable>
  )
}
