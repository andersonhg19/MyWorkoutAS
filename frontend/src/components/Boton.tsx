import React from 'react'

import { Pressable, PressableStateCallbackType, StyleProp, ViewStyle } from 'react-native'

import { RADIO, useColores } from '@tema'

import { Degradado } from './Degradado'
import { Icono, NombreIcono } from './Icono'
import { Texto } from './Texto'

interface Props {
  texto: string
  alTocar: () => void
  /** Al mantenerlo pulsado, y al soltarlo. */
  alMantener?: () => void
  alSoltar?: () => void
  clase?: 'principal' | 'normal' | 'plano'
  alto?: number
  tam?: number
  inactivo?: boolean
  etiqueta?: string
  elegido?: boolean
  icono?: NombreIcono
  style?: StyleProp<ViewStyle>
}

/** En la web, Pressable también avisa cuando el puntero pasa por encima. */
type Estado = PressableStateCallbackType & { hovered?: boolean }

export const Boton: React.FC<Props> = ({
  texto,
  alTocar,
  alMantener,
  alSoltar,
  clase = 'normal',
  alto = 52,
  tam = 18,
  inactivo,
  etiqueta,
  elegido,
  icono,
  style,
}) => {
  const c = useColores()
  const principal = clase === 'principal'
  const fondo = { principal: 'transparent', normal: c.hundido, plano: 'transparent' }[clase]
  const tinta = principal ? c.sobreAccion : clase === 'plano' ? c.accion : c.tinta
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiqueta ?? texto}
      accessibilityState={{ disabled: !!inactivo, selected: elegido }}
      disabled={inactivo}
      onPress={alTocar}
      onLongPress={alMantener}
      onPressOut={alSoltar}
      style={(estado: Estado) => {
        const encima = !inactivo && estado.hovered
        return [
          {
            minHeight: alto,
            paddingHorizontal: 18,
            borderRadius: principal ? RADIO.pastilla : RADIO.control,
            flexDirection: 'row' as const,
            gap: 8,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: encima && !principal && clase === 'normal' ? c.linea : fondo,
            borderWidth: elegido ? 2 : clase === 'normal' ? 1 : 0,
            borderColor: elegido ? c.accion : c.linea,
            opacity: inactivo ? 0.4 : 1,
            transform: [{ scale: estado.pressed ? 0.96 : encima ? 1.02 : 1 }],
            overflow: 'hidden' as const,
          },
          principal && !inactivo && { boxShadow: `0 ${encima ? 10 : 6}px ${encima ? 28 : 18}px ${c.brillo}` },
          elegido && { backgroundColor: c.superficie },
          style,
        ]
      }}
    >
      {principal && <Degradado colores={c.degradado} radio={RADIO.pastilla} />}
      {icono && <Icono nombre={icono} color={elegido ? c.accion : tinta} tam={Math.round(tam * 1.2)} />}
      {!!texto && (
        <Texto
          tam={tam}
          peso="fuerte"
          color={elegido ? c.accion : tinta}
          style={{ textAlign: 'center', flexShrink: 1 }}
        >
          {texto}
        </Texto>
      )}
    </Pressable>
  )
}
