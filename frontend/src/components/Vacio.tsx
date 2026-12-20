import React from 'react'

import { View } from 'react-native'

import { useColores } from '@tema'

import { Boton } from './Boton'
import { Mascota, Pose } from './Mascota'
import { Texto } from './Texto'

interface Props {
  titulo: string
  texto?: string
  pose?: Pose
  /** El primer paso para que deje de estar vacío. */
  accion?: { texto: string; alTocar: () => void }
}

/** «Aún no hay nada»: Chadacami dice qué va a aparecer aquí y cuál es el primer paso. */
export const Vacio: React.FC<Props> = ({ titulo, texto, pose = 'hola', accion }) => {
  const c = useColores()
  return (
    <View style={{ alignItems: 'center', gap: 8, paddingVertical: 8 }}>
      <Mascota pose={pose} tam={120} />
      <Texto tam="destacado" peso="fuerte" style={{ textAlign: 'center' }}>
        {titulo}
      </Texto>
      {texto && (
        <Texto tam="nota" color={c.tinta2} style={{ textAlign: 'center', maxWidth: 420 }}>
          {texto}
        </Texto>
      )}
      {accion && <Boton texto={accion.texto} alTocar={accion.alTocar} style={{ marginTop: 8 }} />}
    </View>
  )
}
