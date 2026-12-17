import React, { useState } from 'react'

import { View } from 'react-native'

import { Boton } from '@componentes/Boton'
import { Mascota } from '@componentes/Mascota'
import { Aviso, Contador, Pagina, Panel } from '@componentes/Panel'
import { Texto } from '@componentes/Texto'
import { useCuenta } from '@contextos/Cuenta'
import { useT } from '@contextos/Idioma'
import { CLAVE, Metas, Metrica, NOMBRE_METRICA, RANGOS, Rango, acotar, avisoDe } from '@logica/metas'
import { useColores } from '@tema'

import type { Volver } from './CintaYPulso'

const METRICAS: Metrica[] = ['minutos', 'kcal', 'pasos', 'km']

/** Una meta: apagada ("Sin meta") o con su valor y − / +. */
const UnaMeta: React.FC<{
  nombre: string
  nota: string
  rango: Rango
  valor: number | undefined
  alCambiar: (v: number | undefined) => void
}> = ({ nombre, nota, rango, valor, alCambiar }) => {
  const c = useColores()
  const t = useT()
  return (
    <View style={{ gap: 8 }}>
      {valor === undefined ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Texto style={{ flex: 1 }}>{nombre}</Texto>
          <Boton
            texto={t('metas.poner', 'Poner meta')}
            etiqueta={`${t('metas.poner', 'Poner meta')}: ${nombre}`}
            alto={48}
            alTocar={() => alCambiar(rango.propuesta)}
          />
        </View>
      ) : (
        <>
          <Contador
            rotulo={nombre}
            valor={valor}
            unidad={rango.unidad}
            min={rango.min}
            max={rango.max}
            paso={rango.paso}
            alCambiar={(v) => alCambiar(acotar(rango, v))}
          />
          <Aviso texto={avisoDe(rango, valor)} />
          <Boton
            texto={t('metas.quitar', 'Quitar esta meta')}
            etiqueta={`${t('metas.quitar', 'Quitar esta meta')}: ${nombre}`}
            clase="plano"
            alTocar={() => alCambiar(undefined)}
          />
        </>
      )}
      <Texto tam={14} color={c.tinta2}>
        {nota}
      </Texto>
    </View>
  )
}

export const PantallaMetas: React.FC<Volver> = ({ volver }) => {
  const { perfil, api, ponerPerfil } = useCuenta()
  const t = useT()
  const [error, setError] = useState<string | null>(null)
  if (!perfil || !api) return null
  const metas: Metas = perfil.entreno.metas ?? {}

  const guardar = (cambio: Partial<Metas>, dias?: 2 | 3 | 4 | 5) => {
    const nuevas: Metas = { ...metas, ...cambio }
    for (const k of Object.keys(nuevas) as (keyof Metas)[]) if (nuevas[k] === undefined) delete nuevas[k]
    const { plan, casa, ...resto } = perfil
    const nuevo = { ...resto, diasSemana: dias ?? perfil.diasSemana, entreno: { ...perfil.entreno, metas: nuevas } }
    setError(null)
    ponerPerfil({ ...nuevo, plan, casa })
    api.guardarPerfil(nuevo).catch((e: unknown) => {
      ponerPerfil(perfil)
      setError(e instanceof Error ? e.message : 'Algo falló')
    })
  }

  const notas: Record<Metrica, string> = {
    minutos: t(
      'metas.nota_minutos',
      'Cuentan los minutos a paso vivo o más (3 MET: unos 4 km/h en plano) y las rutinas que confirmes.',
    ),
    kcal: t('metas.nota_kcal', 'Estimadas (≈): solo lo que gastas de más por moverte, no lo de estar quieto.'),
    pasos: t('metas.nota_pasos', 'Estimados (≈) con tu velocidad y estatura: la cinta no los cuenta. Error ±10 %.'),
    km: t('metas.nota_km', 'La distancia que marca la banda de la cinta.'),
  }

  return (
    <Pagina titulo={t('perfil.metas', 'Mis metas')} alVolver={volver}>
      <Aviso texto={error} />
      <Panel destacado>
        <Mascota
          pose="hola"
          tam={110}
          dice={t('metas.chadacami', 'Tú pones las metas y yo te aviso cuando las cumplas de verdad, sin trampas.')}
        />
      </Panel>
      <Panel titulo={t('metas.dia', 'Cada día')}>
        {METRICAS.map((m) => (
          <UnaMeta
            key={m}
            nombre={t(`metas.${m}`, NOMBRE_METRICA[m])}
            nota={notas[m]}
            rango={RANGOS[m]}
            valor={metas[CLAVE[m]]}
            alCambiar={(v) => guardar({ [CLAVE[m]]: v })}
          />
        ))}
      </Panel>
      <Panel titulo={t('metas.semana', 'Cada semana')}>
        <Contador
          rotulo={t('metas.dias', 'Días de entreno')}
          valor={perfil.diasSemana}
          unidad=""
          min={2}
          max={5}
          alCambiar={(d) => guardar({}, d as 2 | 3 | 4 | 5)}
        />
        <UnaMeta
          nombre={t('metas.minutos_semana', 'Minutos activos')}
          nota={t(
            'metas.nota_semana',
            'La OMS recomienda 150 a 300 minutos por semana. Sin meta, la tuya se ajusta sola a lo que vienes haciendo. Subirla vale desde hoy; bajarla, desde el lunes.',
          )}
          rango={RANGOS.semana}
          valor={metas.minutosSemana}
          alCambiar={(v) => guardar({ minutosSemana: v })}
        />
      </Panel>
    </Pagina>
  )
}
