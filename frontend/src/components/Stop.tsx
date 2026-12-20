import React from 'react'

import { Pressable } from 'react-native'

import { useT } from '@contextos/Idioma'
import { RADIO, useColores } from '@tema'

import { Texto } from './Texto'

interface Props {
  alParar: () => void
  deteniendo: boolean
  quieta: boolean
  alto: number
}

/** Actúa al PRESIONAR (no al soltar), sin confirmar y sin animación. Nunca se deshabilita: repetirlo es seguro. */
export const Stop: React.FC<Props> = ({ alParar, deteniendo, quieta, alto }) => {
  const c = useColores()
  const t = useT()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('consola.stop', 'STOP: detener la banda')}
      onPressIn={alParar}
      onPress={alParar}
      style={{
        height: alto,
        borderRadius: RADIO.control,
        backgroundColor: c.stop,
        borderWidth: 3,
        borderColor: c.sobreStop,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Texto tam={deteniendo || quieta ? 30 : 44} peso="fuerte" color={c.sobreStop}>
        {deteniendo
          ? t('consola.deteniendo', 'Deteniendo…')
          : quieta
            ? t('consola.detenida', 'Banda detenida')
            : 'STOP'}
      </Texto>
    </Pressable>
  )
}
