import React from 'react'

import { View } from 'react-native'

import { Acordeon } from '@componentes/Acordeon'
import { Boton } from '@componentes/Boton'
import { Mascota } from '@componentes/Mascota'
import { Aviso, Contador, Opciones, Pagina, Panel } from '@componentes/Panel'
import { Texto } from '@componentes/Texto'
import { useCuenta } from '@contextos/Cuenta'
import { useT } from '@contextos/Idioma'
import { useCambioPerfil } from '@hooks/useAccion'
import { useDatos } from '@hooks/useDatos'
import { CLAVE, Metas, Metrica, NOMBRE_METRICA, RANGOS, Rango, acotar, avisoDe, metasDe } from '@logica/metas'
import { useColores } from '@tema'

import type { Volver } from './CintaYPulso'

const METRICAS: Metrica[] = ['minutos', 'kcal', 'pasos', 'km']

const UnContador: React.FC<{ nombre: string; rango: Rango; valor: number; alCambiar: (v: number) => void }> = ({
  nombre,
  rango,
  valor,
  alCambiar,
}) => (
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
  </>
)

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
          <UnContador nombre={nombre} rango={rango} valor={valor} alCambiar={alCambiar} />
          <Boton
            texto={t('metas.quitar', 'Quitar esta meta')}
            etiqueta={`${t('metas.quitar', 'Quitar esta meta')}: ${nombre}`}
            clase="plano"
            alTocar={() => alCambiar(undefined)}
          />
        </>
      )}
      <Texto tam="nota" color={c.tinta2}>
        {nota}
      </Texto>
    </View>
  )
}

export const PantallaMetas: React.FC<Volver> = ({ volver }) => {
  const { perfil, api } = useCuenta()
  const { cambiar: guardarPerfil, error } = useCambioPerfil()
  const t = useT()
  const c = useColores()
  const { dato: semana, recargar } = useDatos('semana', (a) => a.miSemana())
  if (!perfil || !api) return null
  const propias: Metas = perfil.entreno.metas ?? {}
  const sinPoner = METRICAS.every((m) => !propias[CLAVE[m]])
  /* Sin metas propias rigen las de partida: al tocar una, se quedan todas como suyas. */
  const metas: Metas = sinPoner ? { ...propias, ...metasDe(semana?.rachaDias?.metas) } : propias
  const activas = METRICAS.filter((m) => metas[CLAVE[m]])
  /* La única que queda no se quita: algo tiene que decir cuándo cuenta el día. */
  const alternar = (m: Metrica) => {
    if (!metas[CLAVE[m]]) return guardar({ [CLAVE[m]]: RANGOS[m].propuesta })
    if (activas.length > 1) guardar({ [CLAVE[m]]: undefined })
  }

  const guardar = (cambio: Partial<Metas>, dias?: 2 | 3 | 4 | 5) => {
    const nuevas: Metas = { ...metas, ...cambio }
    for (const k of Object.keys(nuevas) as (keyof Metas)[]) if (nuevas[k] === undefined) delete nuevas[k]
    void guardarPerfil({ campos: { diasSemana: dias ?? perfil.diasSemana }, entreno: { metas: nuevas } }).then(recargar)
  }

  const nombres = Object.fromEntries(METRICAS.map((m) => [m, t(`metas.${m}`, NOMBRE_METRICA[m])])) as Record<
    Metrica,
    string
  >
  const notas: Record<Metrica, string> = {
    minutos: t(
      'metas.nota_minutos',
      'Todo el tiempo de entreno, el mismo que marca la caminadora, y las rutinas que confirmes.',
    ),
    kcal: t('metas.nota_kcal', 'Las que marca la caminadora. En rutinas y fuerza son un estimado.'),
    pasos: t(
      'metas.nota_pasos',
      'Los de la caminadora; si no los cuenta, un estimado con tu estatura. En días sin caminadora no se piden.',
    ),
    km: t('metas.nota_km', 'La que marca la caminadora. En días sin caminadora no se pide.'),
  }

  return (
    <Pagina titulo={t('perfil.metas', 'Mis metas')} alVolver={volver}>
      <Aviso tipo="error" texto={error} />
      <Panel destacado>
        <Mascota
          pose="hola"
          tam={110}
          dice={t('metas.chadacami', 'Tú pones las metas y yo te aviso cuando las cumplas de verdad, sin trampas.')}
        />
      </Panel>
      <Panel titulo={t('metas.dia', 'Cada día')}>
        <Texto>{t('metas.anillos', 'Cada meta es un anillo. Al cerrarlos todos, el día cuenta para tu racha.')}</Texto>
        {sinPoner && (
          <Aviso tipo="info" texto={t('metas.partida', 'Estas son para empezar. Cámbialas cuando quieras.')} />
        )}
        <Opciones
          rotulo={t('metas.tus_anillos', 'Tus anillos')}
          valor={activas}
          opciones={METRICAS.map((m) => [m, nombres[m]] as const)}
          alElegir={alternar}
        />
        {activas.map((m) => (
          <UnContador
            key={m}
            nombre={nombres[m]}
            rango={RANGOS[m]}
            valor={metas[CLAVE[m]]!}
            alCambiar={(v) => guardar({ [CLAVE[m]]: v })}
          />
        ))}
      </Panel>
      <Acordeon titulo={t('metas.de_donde', '¿De dónde sale cada número?')}>
        {METRICAS.map((m) => (
          <View key={m} style={{ gap: 2 }}>
            <Texto peso="fuerte">{nombres[m]}</Texto>
            <Texto tam="nota" color={c.tinta2}>
              {notas[m]}
            </Texto>
          </View>
        ))}
      </Acordeon>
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
          nombre={t('metas.minutos_semana', 'Minutos de entreno')}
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
