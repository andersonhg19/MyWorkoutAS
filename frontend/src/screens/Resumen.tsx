import React, { useMemo, useState } from 'react'

import { View } from 'react-native'

import { Boton } from '@componentes/Boton'
import { Mascota } from '@componentes/Mascota'
import { Opciones, Pagina } from '@componentes/Panel'
import { Silueta } from '@componentes/Silueta'
import { Texto } from '@componentes/Texto'
import { useT } from '@contextos/Idioma'
import type { Terminado } from '@hooks/useEntreno'
import { aKm, aReloj } from '@logica/formato'
import type { Sensacion } from '@servicios/casa'
import { vo2 } from '@sesion'
import { useColores } from '@tema'

interface Props {
  terminado: Terminado
  /** Quien pidió no ver peso ni calorías. */
  sinCalorias?: boolean
  mensaje?: string
  alSentir?: (s: Sensacion) => void
  alCerrar: () => void
}

export const Resumen: React.FC<Props> = ({ terminado, sinCalorias, mensaje, alSentir, alCerrar }) => {
  const { sesion, guardado } = terminado
  const c = useColores()
  const t = useT()
  const [sensacion, setSensacion] = useState<Sensacion>()
  const escalones = useMemo(() => sesion.muestras.map((m) => ({ s: m.s, esfuerzo: vo2(m.v, m.i) })), [sesion])
  const pulsos = sesion.muestras.flatMap((m) => (m.p ? [m.p] : []))
  const datos: [string, string][] = [
    [t('resumen.tiempo', 'Tiempo'), aReloj(sesion.segundos)],
    [t('resumen.distancia', 'Distancia'), `${aKm(sesion.distanciaM)} km`],
    [t('resumen.desnivel', 'Desnivel'), `${Math.round(sesion.desnivelM)} m`],
  ]
  if (!sinCalorias) datos.push([t('resumen.energia', 'Energía activa'), `≈ ${Math.round(sesion.kcal)} kcal`])
  if (pulsos.length) {
    datos.push([
      t('resumen.pulso', 'Pulso medio'),
      String(Math.round(pulsos.reduce((a, b) => a + b, 0) / pulsos.length)),
    ])
  }
  const donde = {
    servidor: t('resumen.guardado', 'Guardado'),
    dispositivo: t('resumen.aqui', 'Guardado en este dispositivo'),
    no: t('resumen.no', 'No se pudo guardar en este dispositivo'),
  }[guardado]
  return (
    <Pagina titulo={t('resumen.titulo', 'Buen recorrido')} ancho={640}>
      <View style={{ gap: 8 }}>
        <Silueta
          escalones={escalones}
          total={Math.max(1, sesion.segundos)}
          alto={140}
          descripcion={`Perfil de esfuerzo de ${aReloj(sesion.segundos)}`}
        />
        <Texto tam={15} color={c.tinta2}>
          {t('resumen.perfil', 'Perfil de esfuerzo')}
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
      <Mascota
        pose={sensacion === 'dolor' ? 'descansa' : 'celebra'}
        tam={96}
        dice={mensaje ?? t('resumen.chada', '¡Eso es! Cada recorrido suma. Hidrátate y estira un poco.')}
      />
      {alSentir && (
        <Opciones
          rotulo={t('resumen.sento', '¿Cómo te sentó?')}
          valor={sensacion}
          opciones={[
            ['facil', t('resumen.facil', 'Muy fácil')],
            ['bien', t('resumen.bien', 'Bien')],
            ['cansancio', t('resumen.cansancio', 'Cansancio')],
            ['dolor', t('resumen.dolor', 'Dolor')],
          ]}
          alElegir={(s) => {
            setSensacion(s)
            alSentir(s)
          }}
        />
      )}
      {sensacion === 'dolor' && (
        <Texto color={c.aviso}>
          {t(
            'resumen.dolor_nota',
            'Descansa hasta que pase. Si es en el pecho, es fuerte o no cede, busca atención médica.',
          )}
        </Texto>
      )}
      <Boton texto={t('comun.listo', 'Listo')} clase="principal" alto={60} alTocar={alCerrar} />
      <Texto tam={15} color={guardado === 'no' ? c.aviso : c.tinta2} role="status">
        {donde}
      </Texto>
    </Pagina>
  )
}
