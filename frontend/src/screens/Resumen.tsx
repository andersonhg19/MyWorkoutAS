import React, { useMemo } from 'react'

import { ScrollView, View } from 'react-native'

import { Boton } from '@componentes/Boton'
import { Silueta } from '@componentes/Silueta'
import { Texto } from '@componentes/Texto'
import type { SesionGuardada } from '@logica/almacen'
import { aKm, aReloj } from '@logica/formato'
import { vo2 } from '@sesion'
import { useColores } from '@tema'

interface Props {
  sesion: SesionGuardada
  guardado: boolean
  alCerrar: () => void
}

export const Resumen: React.FC<Props> = ({ sesion, guardado, alCerrar }) => {
  const c = useColores()
  const escalones = useMemo(() => sesion.muestras.map((m) => ({ s: m.s, esfuerzo: vo2(m.v, m.i) })), [sesion])
  const pulsos = sesion.muestras.flatMap((m) => (m.p ? [m.p] : []))
  const datos: [string, string][] = [
    ['Tiempo', aReloj(sesion.segundos)],
    ['Distancia', `${aKm(sesion.distanciaM)} km`],
    ['Desnivel', `${Math.round(sesion.desnivelM)} m`],
    ['Energía activa', `≈ ${Math.round(sesion.kcal)} kcal`],
  ]
  if (pulsos.length) datos.push(['Pulso medio', String(Math.round(pulsos.reduce((a, b) => a + b, 0) / pulsos.length))])
  return (
    <ScrollView
      style={{ backgroundColor: c.fondo }}
      contentContainerStyle={{ padding: 24, gap: 24, width: '100%', maxWidth: 640, alignSelf: 'center' }}
    >
      <Texto tam={32} peso="fuerte" role="heading">
        Buen recorrido
      </Texto>
      <View style={{ gap: 8 }}>
        <Silueta
          escalones={escalones}
          total={Math.max(1, sesion.segundos)}
          alto={140}
          descripcion={`Perfil de esfuerzo de ${aReloj(sesion.segundos)}`}
        />
        <Texto tam={15} color={c.tinta2}>
          Perfil de esfuerzo
        </Texto>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 20 }}>
        {datos.map(([rotulo, valor]) => (
          <View key={rotulo} style={{ width: '50%' }}>
            <Texto tam={38} peso="cifra">
              {valor}
            </Texto>
            <Texto tam={16} color={c.tinta2}>
              {rotulo}
            </Texto>
          </View>
        ))}
      </View>
      <Boton texto="Listo" clase="principal" alto={60} alTocar={alCerrar} />
      <Texto tam={15} color={guardado ? c.tinta2 : c.aviso} role="status">
        {guardado ? 'Guardado en este dispositivo' : 'No se pudo guardar en este dispositivo'}
      </Texto>
    </ScrollView>
  )
}
