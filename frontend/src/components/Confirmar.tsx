import React, { useState } from 'react'

import { View } from 'react-native'

import { useT } from '@contextos/Idioma'
import { useColores } from '@tema'

import { Boton } from './Boton'
import { Texto } from './Texto'

interface Props {
  /** El botón de siempre: «Borrar», «Dejar este plan»… */
  texto: string
  /** Qué pasa si sigue: «La foto se borra para siempre.» */
  pregunta: string
  /** El botón que lo hace: «Sí, borrar». */
  confirmar: string
  etiqueta?: string
  clase?: 'principal' | 'normal' | 'plano'
  alto?: number
  inactivo?: boolean
  alConfirmar: () => void
}

/**
 * Lo que no se puede deshacer pide un segundo toque, en el mismo sitio y con la consecuencia dicha:
 * así no se borra nada por rozar la pantalla. Un solo componente para todos los borrados caros.
 */
export const Confirmar: React.FC<Props> = ({
  texto,
  pregunta,
  confirmar,
  etiqueta,
  clase = 'plano',
  alto,
  inactivo,
  alConfirmar,
}) => {
  const t = useT()
  const c = useColores()
  const [abierto, setAbierto] = useState(false)
  if (!abierto)
    return (
      <Boton
        texto={texto}
        etiqueta={etiqueta}
        clase={clase}
        alto={alto}
        inactivo={inactivo}
        alTocar={() => setAbierto(true)}
      />
    )
  return (
    <View style={{ gap: 8 }}>
      <Texto color={c.aviso} role="alert">
        {pregunta}
      </Texto>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Boton
          texto={confirmar}
          inactivo={inactivo}
          style={{ flexGrow: 1 }}
          alTocar={() => {
            setAbierto(false)
            alConfirmar()
          }}
        />
        <Boton texto={t('comun.cancelar', 'Cancelar')} clase="plano" alTocar={() => setAbierto(false)} />
      </View>
    </View>
  )
}
