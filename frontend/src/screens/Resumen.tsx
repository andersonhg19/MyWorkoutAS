import React, { useMemo, useState } from 'react'

import { View } from 'react-native'

import { Aparecer } from '@componentes/Aparecer'
import { Boton } from '@componentes/Boton'
import { CifraViva } from '@componentes/CifraViva'
import { Llama } from '@componentes/Llama'
import { Mascota } from '@componentes/Mascota'
import { Aviso, Opciones, Pagina, Panel } from '@componentes/Panel'
import { Silueta } from '@componentes/Silueta'
import { Texto } from '@componentes/Texto'
import { useT } from '@contextos/Idioma'
import { useDatos } from '@hooks/useDatos'
import type { Terminado } from '@hooks/useEntreno'
import { aKm, aReloj } from '@logica/formato'
import type { Sensacion } from '@servicios/casa'
import { vo2 } from '@sesion'
import { useColores } from '@tema'

import { MedallaDe, useMedallasNuevas } from './perfil/Logros'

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
  const { dato: semana } = useDatos('semana', (api) => api.miSemana())
  const nuevas = useMedallasNuevas(guardado === 'servidor')
  const datos: [string, number, (v: number) => string][] = [
    [t('resumen.tiempo', 'Tiempo'), sesion.segundos, aReloj],
    [t('resumen.distancia', 'Distancia'), sesion.distanciaM, (v) => `${aKm(v)} km`],
    [t('resumen.desnivel', 'Desnivel'), sesion.desnivelM, (v) => `${Math.round(v)} m`],
  ]
  if (!sinCalorias) datos.push([t('resumen.energia', 'Energía activa'), sesion.kcal, (v) => `≈ ${Math.round(v)} kcal`])
  if (pulsos.length) {
    datos.push([
      t('resumen.pulso', 'Pulso medio'),
      pulsos.reduce((a, b) => a + b, 0) / pulsos.length,
      (v) => String(Math.round(v)),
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
        {datos.map(([rotulo, valor, formato]) => (
          <View key={rotulo} style={{ width: '50%' }}>
            <CifraViva tam="cifraM" valor={valor} formato={formato} />
            <Texto tam="nota" color={c.tinta2}>
              {rotulo}
            </Texto>
          </View>
        ))}
      </View>
      <Mascota
        pose={sensacion === 'dolor' ? 'descansa' : 'celebra'}
        tam={120}
        dice={mensaje ?? t('resumen.chada', '¡Eso es! Cada recorrido suma. Hidrátate y estira un poco.')}
      />
      {nuevas.length > 0 && (
        <Panel destacado titulo={t('resumen.medalla', '¡Medalla nueva!')}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center' }}>
            {nuevas.map((l) => (
              <Aparecer key={l.familia.id} style={{ alignItems: 'center', gap: 4 }}>
                <MedallaDe l={l} tam={112} />
                <Texto peso="fuerte">{l.familia.titulo}</Texto>
              </Aparecer>
            ))}
          </View>
          <Texto style={{ textAlign: 'center' }}>
            {t('resumen.protector', 'Cada medalla te da un protector de racha.')}
          </Texto>
        </Panel>
      )}
      {semana?.rachaDias && semana.rachaDias.dias > 0 && !sesion.prueba && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Llama viva tam={40} />
          <Texto peso="fuerte" style={{ flex: 1 }}>
            {t('resumen.racha_dias', 'Racha de {n} días. Esta semana: {d} de {m}.', {
              d: semana.semana.dias,
              m: semana.semana.meta,
              n: semana.rachaDias.dias,
            })}
          </Texto>
        </View>
      )}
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
        <Aviso
          texto={t(
            'resumen.dolor_nota',
            'Descansa hasta que pase. Si es en el pecho, es fuerte o no cede, busca atención médica.',
          )}
        />
      )}
      <Boton texto={t('comun.listo', 'Listo')} clase="principal" alto={60} alTocar={alCerrar} />
      <Texto tam={15} color={guardado === 'no' ? c.aviso : c.tinta2} role="status">
        {donde}
      </Texto>
    </Pagina>
  )
}
