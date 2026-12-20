import React, { useState } from 'react'

import { View } from 'react-native'

import { useT } from '@contextos/Idioma'
import { RADIO, useColores } from '@tema'
import { copiar } from '@utils/dispositivo'

import { Boton } from './Boton'
import { Degradado } from './Degradado'
import { Texto } from './Texto'

/* Piezas de las guías paso a paso (reloj, ícono en el teléfono). */

export const Copiable: React.FC<{ rotulo: string; valor: string }> = ({ rotulo, valor }) => {
  const c = useColores()
  const t = useT()
  const [copiado, setCopiado] = useState(false)
  return (
    <View style={{ gap: 6 }}>
      <View style={{ backgroundColor: c.hundido, borderRadius: RADIO.control, padding: 10 }}>
        <Texto tam="mini" color={c.tinta2} selectable numberOfLines={2}>
          {valor}
        </Texto>
      </View>
      <Boton
        texto={copiado ? t('comun.copiado', 'Copiado') : rotulo}
        icono={copiado ? 'check' : undefined}
        clase={copiado ? 'normal' : 'principal'}
        alTocar={() => void copiar(valor).then(setCopiado)}
      />
    </View>
  )
}

/** Un toque en pantalla del iPhone, dibujado como pastilla: así se reconoce lo que hay que buscar. */
export const Toque: React.FC<{ texto: string; fuerte?: boolean }> = ({ texto, fuerte }) => {
  const c = useColores()
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: RADIO.pastilla,
        overflow: 'hidden',
        backgroundColor: fuerte ? 'transparent' : c.hundido,
        borderWidth: fuerte ? 0 : 1,
        borderColor: c.linea,
      }}
    >
      {fuerte && <Degradado colores={c.degradado} radio={RADIO.pastilla} />}
      <Texto tam="nota" peso="fuerte" color={fuerte ? c.sobreAccion : c.tinta}>
        {texto}
      </Texto>
    </View>
  )
}

/** Paso numerado con una línea que lo une al siguiente, como las guías de configuración de las apps grandes. */
export const PasoGuia: React.FC<React.PropsWithChildren<{ n: number; titulo: string; ultimo?: boolean }>> = ({
  n,
  titulo,
  ultimo,
  children,
}) => {
  const c = useColores()
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <View style={{ alignItems: 'center', width: 30 }}>
        <View
          style={{
            width: 30,
            height: 30,
            borderRadius: 15,
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Degradado colores={c.degradado} radio={15} />
          <Texto tam="nota" peso="cifra" color={c.sobreAccion}>
            {String(n)}
          </Texto>
        </View>
        {!ultimo && <View style={{ flex: 1, width: 2, backgroundColor: c.linea, marginVertical: 4 }} />}
      </View>
      <View style={{ flex: 1, gap: 8, paddingBottom: ultimo ? 0 : 16 }}>
        <Texto peso="fuerte">{titulo}</Texto>
        {children}
      </View>
    </View>
  )
}
