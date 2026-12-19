/* Preparación física: su propia sección, sin mezclarla con fuerza ni con la caminadora. Programas citados, la batería
   de pruebas cada 4 semanas para ver el avance y, para el aguante, los planes de caminadora que le sirven. */
import React, { useState } from 'react'

import { Linking, View } from 'react-native'

import { Acordeon } from '@componentes/Acordeon'
import { Boton } from '@componentes/Boton'
import { Mascota } from '@componentes/Mascota'
import { Aviso, Contador, Pagina, Panel } from '@componentes/Panel'
import { Texto } from '@componentes/Texto'
import { useCuenta } from '@contextos/Cuenta'
import { useT } from '@contextos/Idioma'
import { useGuardarPerfil } from '@hooks/useGuardarPerfil'
import { aFecha } from '@logica/formato'
import {
  Bateria,
  IdPrueba,
  PRUEBAS,
  anotarBateria,
  cinturaAltura,
  diasParaLaProxima,
  leerBaterias,
  pruebaDe,
  quitarBateria,
  resumenPrueba,
} from '@logica/pruebas'
import { RADIO, useColores } from '@tema'
import { mensajeDe } from '@utils/errores'

import { PROGRAMAS, esPreparacion } from '../fuerza'
import { TarjetaPrograma } from './Fuerza'

/** Las baterías viven en el perfil, como el programa de fuerza: viajan entre dispositivos. */
export const usePruebas = () => {
  const { perfil } = useCuenta()
  const guardarPerfil = useGuardarPerfil()
  const lista = leerBaterias((perfil?.entreno as { pruebas?: unknown } | undefined)?.pruebas)
  const guardar = (nueva: Bateria[]) => guardarPerfil({ entreno: { pruebas: nueva } })
  return { lista, guardar, alturaCm: perfil?.alturaCm }
}

const valorTexto = (id: IdPrueba, x: number) => `${x} ${pruebaDe(id).unidad}`

const ResumenPruebas: React.FC<{ lista: Bateria[]; alturaCm?: number }> = ({ lista, alturaCm }) => {
  const t = useT()
  const c = useColores()
  return (
    <View style={{ gap: 8 }}>
      {PRUEBAS.map((d) => {
        const r = resumenPrueba(lista, d.id)
        if (r.ultima === undefined) return null
        const cambio =
          r.cambio === undefined || r.cambio === 0
            ? ''
            : ` · ${r.cambio > 0 ? '+' : ''}${r.cambio} ${d.unidad} desde la primera`
        const ca = d.id === 'cintura' && alturaCm ? cinturaAltura(r.ultima, alturaCm) : null
        return (
          <View key={d.id} style={{ padding: 12, borderRadius: RADIO.panel, backgroundColor: c.hundido, gap: 2 }}>
            <Texto peso="fuerte">{`${d.nombre}: ${valorTexto(d.id, r.ultima)}`}</Texto>
            <Texto tam={14} color={r.mejoro === undefined ? c.tinta2 : r.mejoro ? c.accion : c.aviso}>
              {`${t('pruebas.mejor', 'Tu mejor')}: ${valorTexto(d.id, r.mejor!)}${cambio}`}
            </Texto>
            {ca && (
              <Texto tam={14} color={ca.nivel === 'sano' ? c.accion : c.aviso}>
                {t('pruebas.cintura_altura', 'Cintura/altura {r}: {n}', {
                  r: ca.r.toFixed(2),
                  n:
                    ca.nivel === 'sano'
                      ? t('pruebas.sano', 'saludable (menos de 0,5)')
                      : ca.nivel === 'aumentado'
                        ? t('pruebas.aumentado', 'riesgo aumentado (0,5 a 0,59)')
                        : t('pruebas.alto', 'riesgo alto (0,6 o más)'),
                })}
              </Texto>
            )}
          </View>
        )
      })}
    </View>
  )
}

/** Lo que se ve en Planes → Preparación física. */
export const SeccionPreparacion: React.FC<{ ir: (r: string) => void }> = ({ ir }) => {
  const t = useT()
  const { lista, alturaCm } = usePruebas()
  const faltan = diasParaLaProxima(lista, aFecha())
  const programas = PROGRAMAS.filter(esPreparacion)
  return (
    <>
      <Panel titulo={t('pruebas.titulo', 'Tus pruebas físicas')}>
        <Texto>
          {faltan === null
            ? t(
                'pruebas.nunca',
                'Seis pruebas caseras en unos 20 minutos: así sabes de dónde partes y ves cuánto mejoras cada 4 semanas.',
              )
            : faltan > 0
              ? t('pruebas.faltan', 'Próxima batería en {n} días.', { n: faltan })
              : t('pruebas.toca', 'Ya toca repetir la batería.')}
        </Texto>
        <ResumenPruebas lista={lista} alturaCm={alturaCm} />
        <Boton
          texto={
            lista.length ? t('pruebas.repetir', 'Anotar una batería') : t('pruebas.primera', 'Hacer mi primera batería')
          }
          clase={faltan === null || faltan <= 0 ? 'principal' : undefined}
          alTocar={() => ir('planes/pruebas')}
        />
      </Panel>
      <Panel titulo={t('prepa.programas', 'Programas de preparación física')}>
        {programas.map((p) => (
          <TarjetaPrograma key={p.id} p={p} ir={ir} />
        ))}
      </Panel>
      <Panel titulo={t('prepa.aguante', 'Aguante en la caminadora')}>
        <Texto>
          {t(
            'prepa.aguante_txt',
            'La parte de aguante se hace en la caminadora, sin correr: elige uno de estos planes junto al programa.',
          )}
        </Texto>
        <Boton texto={t('prepa.mochila', 'Mochila en cuesta')} alTocar={() => ir('planes/mochila-en-cuesta')} />
        <Boton texto={t('prepa.diez', '10×1 en cuesta')} alTocar={() => ir('planes/10x1-cuesta')} />
      </Panel>
    </>
  )
}

/** Anotar una batería: cada prueba se marca como hecha o no; solo se guardan las hechas. */
export const PantallaPruebas: React.FC<{ ir: (r: string) => void }> = ({ ir }) => {
  const t = useT()
  const c = useColores()
  const { lista, guardar } = usePruebas()
  const ultimas = Object.fromEntries(PRUEBAS.map((d) => [d.id, resumenPrueba(lista, d.id).ultima ?? d.inicial]))
  const [valores, setValores] = useState<Record<IdPrueba, number>>(ultimas as Record<IdPrueba, number>)
  const [hechas, setHechas] = useState<IdPrueba[]>([])
  const [ocupado, setOcupado] = useState(false)
  const [falla, setFalla] = useState<string | null>(null)
  const [seguro, setSeguro] = useState<string | null>(null)
  /** Al guardar: cuántas de las hechas son tu mejor marca (con historia previa). */
  const [listo, setListo] = useState<{ records: string[]; total: number } | null>(null)
  const volver = { texto: t('prepa.titulo', 'Preparación física'), ir: () => ir('planes') }
  const alternar = (id: IdPrueba) => setHechas((x) => (x.includes(id) ? x.filter((y) => y !== id) : [...x, id]))
  const anotar = () => {
    setOcupado(true)
    setFalla(null)
    const v = Object.fromEntries(hechas.map((id) => [id, valores[id]]))
    const records = hechas
      .filter((id) => {
        const antes = resumenPrueba(lista, id).mejor
        if (antes === undefined) return false
        return pruebaDe(id).mas ? valores[id] > antes : valores[id] < antes
      })
      .map((id) => pruebaDe(id).nombre)
    guardar(anotarBateria(lista, { fecha: aFecha(), v }))
      .then(() => setListo({ records, total: hechas.length }))
      .catch((e: unknown) => setFalla(mensajeDe(e, t('pruebas.no_guardo', 'No se pudo guardar.'))))
      .finally(() => setOcupado(false))
  }
  if (listo) {
    return (
      <Pagina titulo={t('pruebas.anotar', 'Batería de pruebas')} alVolver={volver}>
        <Panel destacado>
          <Mascota
            pose={listo.records.length ? 'celebra' : 'anima'}
            tam={120}
            dice={
              listo.records.length
                ? t('pruebas.record', '¡Nueva mejor marca en {x}! Así se nota el trabajo.', {
                    x: listo.records.join(', '),
                  })
                : t(
                    'pruebas.anotadas',
                    '{n} pruebas anotadas. Este es tu punto de partida: en 4 semanas lo superamos.',
                    {
                      n: listo.total,
                    },
                  )
            }
          />
          <Boton texto={t('comun.listo', 'Listo')} clase="principal" alto={60} alTocar={() => ir('planes')} />
        </Panel>
      </Pagina>
    )
  }
  return (
    <Pagina titulo={t('pruebas.anotar', 'Batería de pruebas')} alVolver={volver}>
      <Texto>
        {t(
          'pruebas.intro',
          'Haz las que puedas, con 5 minutos de descanso entre una y otra. Marca cada una al terminarla. Si algo duele, sáltala.',
        )}
      </Texto>
      {PRUEBAS.map((d) => {
        const hecha = hechas.includes(d.id)
        return (
          <Panel key={d.id} titulo={d.nombre}>
            <Texto tam={15} color={c.tinta2}>
              {d.como}
            </Texto>
            {hecha && (
              <Contador
                rotulo={t('pruebas.resultado', 'Resultado')}
                valor={valores[d.id]}
                unidad={d.unidad}
                min={d.min}
                max={d.max}
                paso={d.paso}
                alCambiar={(x) => setValores((v) => ({ ...v, [d.id]: x }))}
              />
            )}
            <Boton
              texto={
                hecha
                  ? t('pruebas.no_hice', 'No la hice')
                  : t('pruebas.la_hice', 'La hice: anotar {n}', { n: d.nombre })
              }
              clase={hecha ? 'plano' : undefined}
              alTocar={() => alternar(d.id)}
            />
            <Texto
              tam={13}
              color={c.tinta2}
              accessibilityRole="link"
              onPress={() => void Linking.openURL(d.fuente.url)}
            >
              {`${t('pruebas.fuente', 'Fuente')}: ${d.fuente.cita}`}
            </Texto>
          </Panel>
        )
      })}
      <Aviso texto={falla} />
      <Boton
        texto={t('pruebas.guardar', 'Guardar {n} pruebas', { n: hechas.length })}
        clase="principal"
        alto={60}
        inactivo={!hechas.length || ocupado}
        alTocar={anotar}
      />
      {lista.length > 0 && (
        <Acordeon titulo={t('pruebas.historial', 'Baterías anteriores')} plano>
          {lista.map((b) => (
            <View key={b.fecha} style={{ gap: 4, paddingVertical: 6 }}>
              <Texto peso="fuerte">{b.fecha}</Texto>
              <Texto tam={14} color={c.tinta2}>
                {(Object.entries(b.v) as [IdPrueba, number][])
                  .map(([id, x]) => `${pruebaDe(id).nombre}: ${valorTexto(id, x)}`)
                  .join(' · ')}
              </Texto>
              <Boton
                texto={
                  seguro === b.fecha
                    ? t('pruebas.seguro', 'Sí, borrar la del {f}', { f: b.fecha })
                    : t('comun.borrar', 'Borrar')
                }
                clase="plano"
                alTocar={() =>
                  seguro === b.fecha
                    ? void guardar(quitarBateria(lista, b.fecha)).catch((e: unknown) =>
                        setFalla(mensajeDe(e, 'No se pudo borrar.')),
                      )
                    : setSeguro(b.fecha)
                }
              />
            </View>
          ))}
        </Acordeon>
      )}
    </Pagina>
  )
}
