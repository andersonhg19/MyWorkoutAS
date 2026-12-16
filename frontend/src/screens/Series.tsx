import React, { useEffect, useMemo, useState } from 'react'

import { View } from 'react-native'

import { hayBluetooth } from '@cinta'
import { Arte } from '@componentes/Arte'
import { Chips } from '@componentes/Chips'
import { FilaEntreno } from '@componentes/FilaEntreno'
import { Aviso, Pagina, Panel } from '@componentes/Panel'
import { Carrusel, Tarjeta } from '@componentes/Tarjeta'
import { Texto } from '@componentes/Texto'
import { useCuenta } from '@contextos/Cuenta'
import { useT } from '@contextos/Idioma'
import { leerSesiones } from '@logica/almacen'
import { limitesDeUso } from '@logica/propuesta'
import {
  NIVELES,
  SERIES,
  Serie,
  Vez,
  completada,
  entrenoDeSerie,
  fichaDe,
  refDeSerie,
  serieDe,
  sugerirNivel,
} from '@logica/series'
import { RADIO, useColores } from '@tema'

import type { Comun } from './comun'

/** Las veces que la persona activa hizo cada serie, sacadas de sus sesiones guardadas en este equipo. */
export const useVecesPorSerie = (): Record<string, Vez[]> => {
  const { activa } = useCuenta()
  const [veces, setVeces] = useState<Record<string, Vez[]>>({})
  useEffect(() => {
    let vivo = true
    void leerSesiones().then((todas) => {
      const r: Record<string, Vez[]> = {}
      for (const s of todas) {
        const ref = refDeSerie(s.planRef)
        if (!ref || s.prueba || (activa && s.usuario !== activa.userId)) continue
        const serie = serieDe(ref.id)!
        const planeados = entrenoDeSerie(serie, ref.nivel).steps.reduce(
          (a, p) => a + (p.type === 'repeat' ? 0 : p.duration),
          0,
        )
        ;(r[ref.id] ??= []).push({
          fecha: s.inicio,
          nivel: ref.nivel,
          completada: completada(s.segundos, planeados),
          sensacion: s.sensacion,
        })
      }
      if (vivo) setVeces(r)
    })
    return () => {
      vivo = false
    }
  }, [activa])
  return veces
}

const SENSACION = { facil: 'Muy fácil', bien: 'Bien', cansancio: 'Cansancio', dolor: 'Dolor' } as const

/** Quien no trota no ve las series de trote. */
const visibles = (trota: boolean) => SERIES.filter((s) => trota || !s.trota)

export const ListaSeries: React.FC<{ ir: (r: string) => void; trota: boolean }> = ({ ir, trota }) => {
  const t = useT()
  const c = useColores()
  const veces = useVecesPorSerie()
  return (
    <Panel titulo={t('series.titulo', 'Series con niveles')}>
      <Texto tam={15} color={c.tinta2}>
        {t('series.nota', 'Como los programas de la cinta: cada serie tiene 10 niveles y la app te dice cuándo subir.')}
      </Texto>
      <Carrusel>
        {visibles(trota).map((s) => {
          const nivel = sugerirNivel(veces[s.id] ?? []).nivel
          const f = fichaDe(entrenoDeSerie(s, nivel), 80, s.trota)
          return (
            <Tarjeta
              key={s.id}
              tipo={s.arte}
              ancho={236}
              alto={188}
              marca={t('series.nivel', 'Nivel {n}', { n: nivel })}
              titulo={s.nombre}
              datos={[`${f.minutos} min`, t('series.hasta', 'hasta {v} km/h', { v: f.velMax })]}
              etiqueta={`${s.nombre}, nivel ${nivel}`}
              alTocar={() => ir(`planes/serie-${s.id}`)}
            />
          )
        })}
      </Carrusel>
    </Panel>
  )
}

const Dato: React.FC<{ rotulo: string; valor: string }> = ({ rotulo, valor }) => {
  const c = useColores()
  return (
    <View
      style={{
        flexGrow: 1,
        flexBasis: '30%',
        backgroundColor: c.hundido,
        borderRadius: RADIO.control,
        paddingVertical: 10,
        paddingHorizontal: 12,
      }}
    >
      <Texto tam={13} color={c.tinta2}>
        {rotulo}
      </Texto>
      <Texto tam={24} peso="cifra">
        {valor}
      </Texto>
    </View>
  )
}

const Detalle: React.FC<Comun & { serie: Serie }> = ({ serie, entrenando: e, ajustes, ir }) => {
  const t = useT()
  const c = useColores()
  const veces = useVecesPorSerie()[serie.id] ?? []
  const sugerencia = sugerirNivel(veces)
  const [nivel, setNivel] = useState<number | null>(null)
  const elegido = nivel ?? sugerencia.nivel
  const limites = limitesDeUso(ajustes, e.cinta?.limites)
  const entreno = useMemo(() => entrenoDeSerie(serie, elegido, limites), [serie, elegido, limites])
  const f = fichaDe(entreno, ajustes.pesoKg, serie.trota)
  const puede = !e.conectando && (!!e.cinta || hayBluetooth())
  const ultimas = [...veces].sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 5)
  return (
    <Pagina titulo={serie.nombre} alVolver={{ texto: t('menu.planes', 'Planes'), ir: () => ir('planes') }}>
      <View style={{ borderRadius: RADIO.panel, overflow: 'hidden', padding: 18, minHeight: 120, gap: 8 }}>
        <Arte tipo={serie.arte} />
        <View style={{ flex: 1 }} />
        <Texto tam={16} color="#FFFFFF">
          {serie.idea}
        </Texto>
      </View>
      <Aviso texto={veces.length ? sugerencia.porque : null} />
      <Panel>
        <Chips
          rotulo={t('series.elige', 'Elige el nivel')}
          valor={elegido}
          opciones={NIVELES.map((n) => [n, n === sugerencia.nivel ? `${n} ★` : String(n)] as const)}
          alElegir={setNivel}
        />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Dato rotulo={t('series.dura', 'Dura')} valor={`${f.minutos} min`} />
          <Dato rotulo={t('series.kcal', 'Gasto aprox.')} valor={`${f.kcal} kcal`} />
          <Dato rotulo={t('series.pico', 'Esfuerzo pico')} valor={`${f.metPico} MET`} />
          <Dato rotulo={t('series.vel', 'Velocidad máx.')} valor={`${f.velMax} km/h`} />
          <Dato rotulo={t('series.incl', 'Inclinación máx.')} valor={`${f.inclMax} %`} />
        </View>
        <FilaEntreno
          entreno={entreno}
          limites={e.cinta?.limites}
          topes={ajustes}
          accion={t('series.empezar', 'Empezar nivel {n}', { n: elegido })}
          destacada
          alto={72}
          inactivo={!puede}
          alTocar={() => void e.empezar(entreno)}
        />
        <Texto tam={14} color={c.tinta2}>
          {t(
            'series.kcal_nota',
            'Las kcal se calculan con tu peso y las ecuaciones del ACSM; son una guía, no una medida.',
          )}
        </Texto>
      </Panel>
      {ultimas.length > 0 && (
        <Panel titulo={t('series.historia', 'Tus últimas veces')}>
          {ultimas.map((v) => (
            <View key={v.fecha} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <Texto>{new Date(v.fecha).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })}</Texto>
              <Texto color={c.tinta2}>
                {`${t('series.nivel', 'Nivel {n}', { n: v.nivel })} · ${v.completada ? t('series.completa', 'completa') : t('series.incompleta', 'incompleta')}${v.sensacion ? ` · ${t(`resumen.${v.sensacion}`, SENSACION[v.sensacion])}` : ''}`}
              </Texto>
            </View>
          ))}
        </Panel>
      )}
      <Panel titulo={t('series.base', 'En qué se basa')}>
        <Texto tam={15}>{serie.fundamento}</Texto>
        <Texto tam={14} color={c.tinta2}>
          {t(
            'series.seguridad',
            'Topes de seguridad: caminando hasta 6,5 km/h, inclinación hasta 10 % (12 % en los niveles 9 y 10), nunca más de 8 % por encima de 5,5 km/h, y cambios suaves con rampa.',
          )}
        </Texto>
      </Panel>
    </Pagina>
  )
}

export const PantallaSerie: React.FC<Comun & { id: string }> = (p) => {
  const serie = serieDe(p.id)
  if (!serie) return null
  return <Detalle {...p} serie={serie} key={serie.id} />
}
