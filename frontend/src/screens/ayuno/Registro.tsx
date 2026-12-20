/* Lo anotado del ayuno: comidas, ayunos pasados y cómo corregirlos. Todo va dentro de acordeones. */
import React, { useState } from 'react'

import { View } from 'react-native'

import { Acordeon } from '@componentes/Acordeon'
import { Boton } from '@componentes/Boton'
import { Chips } from '@componentes/Chips'
import { Degradado } from '@componentes/Degradado'
import { FilaEditable } from '@componentes/FilaEditable'
import { HoraExacta } from '@componentes/HoraExacta'
import type { NombreIcono } from '@componentes/Icono'
import { Seccion } from '@componentes/Seccion'
import { Texto } from '@componentes/Texto'
import { T, useT } from '@contextos/Idioma'
import {
  aHorasMin,
  calorica,
  comidasDelDia,
  cumplido,
  horasEntre,
  minutosDeComida,
  semanaDeAyunos,
  sugerirOlvidado,
} from '@logica/ayuno'
import { aDiaCorto as dia, aHoraCorta as hora } from '@logica/formato'
import type { Api, Ayuno as AyunoServidor, Comida, Protocolo, TipoComida } from '@servicios/casa'
import { PALETAS, useColores } from '@tema'

const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
const COLORES = PALETAS.ayuno
const MIN = 60_000

/** Hace la llamada y refresca; `hecho` es lo que se le dice a la persona. */
export type Hacer = (f: () => Promise<unknown> | undefined, hecho?: string) => void
const minutosTexto = (m: number) => (m < 60 ? `${Math.max(0, Math.round(m))} min` : aHorasMin(m / 60))

const nombresDeComida = (t: T): Record<TipoComida, string> => ({
  comida: t('ayuno.t_comida', 'Comida'),
  snack: t('ayuno.t_snack', 'Snack'),
  bebida: t('ayuno.t_bebida', 'Bebida con calorías'),
  sin_calorias: t('ayuno.t_sin', 'Sin calorías'),
})
const ICONO_COMIDA: Record<TipoComida, NombreIcono> = {
  comida: 'comida',
  snack: 'snack',
  bebida: 'bebida',
  sin_calorias: 'cafe',
}

/** Una comida de la lista: horas, cuánto duró, corregir o borrar. */
const FilaComida: React.FC<{ x: Comida; hacer: Hacer; api: Api; alBorrar: () => void }> = ({
  x,
  hacer,
  api,
  alBorrar,
}) => {
  const t = useT()
  const c = useColores()
  const nombre = nombresDeComida(t)[x.tipo]
  const inicioMs = Date.parse(x.momento)
  const [tramo, setTramo] = useState({ inicio: inicioMs, fin: x.fin ? Date.parse(x.fin) : inicioMs })
  const dura = minutosDeComida(x)
  const horas = !x.fin
    ? t('ayuno.desde_comiendo', 'desde las {h} · comiendo', { h: hora(inicioMs) })
    : x.sinInicio
      ? t('ayuno.termino_a', 'terminó a las {h}', { h: hora(Date.parse(x.fin)) })
      : `${hora(inicioMs)}–${hora(Date.parse(x.fin))}${dura !== null && calorica(x) ? ` · ${minutosTexto(dura)}` : ''}`
  const editor = (cerrar: () => void) => (
    <>
      <HoraExacta
        rotulo={t('ayuno.empezo_comer', 'Empezó')}
        ms={tramo.inicio}
        alCambiar={(v) => setTramo({ ...tramo, inicio: v })}
      />
      {calorica(x) && (
        <HoraExacta
          rotulo={t('ayuno.termino_comer', 'Terminó')}
          ms={tramo.fin}
          alCambiar={(v) => setTramo({ ...tramo, fin: v })}
        />
      )}
      <Boton
        texto={t('comun.guardar_cambios', 'Guardar cambios')}
        alTocar={() => {
          cerrar()
          hacer(() =>
            api.editarComida(
              x.id,
              new Date(tramo.inicio).toISOString(),
              new Date(calorica(x) ? tramo.fin : tramo.inicio).toISOString(),
            ),
          )
        }}
      />
    </>
  )
  return (
    <FilaEditable
      icono={ICONO_COMIDA[x.tipo]}
      texto={nombre}
      detalle={horas}
      colorDetalle={c.tinta}
      nota={x.finAuto ? t('ayuno.cerro_sola', 'cerrada sola') : undefined}
      etiqueta={`${nombre}, ${horas}${x.fin ? `. ${t('ayuno.tocar_corregir', 'Tocar para corregir')}` : ''}`}
      borrar={t('ayuno.borrar_comida', 'Borrar {x} de las {h}', { x: nombre.toLowerCase(), h: hora(inicioMs) })}
      alBorrar={x.fin ? alBorrar : undefined}
    >
      {x.fin ? editor : undefined}
    </FilaEditable>
  )
}

export const ComidasDeHoy: React.FC<{
  comidas: Comida[]
  hacer: Hacer
  api: Api
  alBorrar: (x: Comida) => void
}> = ({ comidas, hacer, api, alBorrar }) => {
  const t = useT()
  const c = useColores()
  const hoy = comidasDelDia(comidas)
  if (!hoy.length) return null
  const caloricas = hoy.filter(calorica)
  const ultima = caloricas[caloricas.length - 1]
  return (
    <View style={{ gap: 8 }}>
      {caloricas.length > 0 && ultima && (
        <Texto tam="nota" color={c.tinta2}>
          {t('ayuno.ventana_real', 'Comiste entre las {a} y las {b}.', {
            a: hora(Date.parse(caloricas[0].momento)),
            b: hora(Date.parse(ultima.fin ?? ultima.momento)),
          })}
        </Texto>
      )}
      {hoy.map((x) => (
        <FilaComida
          key={`${x.id}-${x.momento}-${x.fin ?? ''}`}
          x={x}
          hacer={hacer}
          api={api}
          alBorrar={() => alBorrar(x)}
        />
      ))}
    </View>
  )
}

/** Una comida que no se marcó a tiempo, con su inicio y su fin: corta el ayuno si cae dentro del que va en marcha. */
export const ComidaPasada: React.FC<{ hacer: Hacer; api: Api }> = ({ hacer, api }) => {
  const t = useT()
  const [atras, setAtras] = useState(0)
  const base = new Date()
  base.setDate(base.getDate() - atras)
  base.setHours(13, 0, 0, 0)
  const [tramo, setTramo] = useState<{ atras: number; inicio: number; fin: number } | null>(null)
  const actual =
    tramo?.atras === atras
      ? tramo
      : {
          atras,
          inicio: Math.min(base.getTime(), Date.now() - 30 * MIN),
          fin: Math.min(base.getTime() + 30 * MIN, Date.now()),
        }
  return (
    <Acordeon plano titulo={t('ayuno.comida_pasada', 'Anotar una comida que no marqué')}>
      <Chips
        rotulo={t('ayuno.dia', 'Día')}
        valor={atras}
        opciones={[
          [0, t('fecha.hoy', 'Hoy')],
          [1, t('fecha.ayer', 'Ayer')],
          [2, t('fecha.anteayer', 'Anteayer')],
        ]}
        alElegir={setAtras}
      />
      <HoraExacta
        rotulo={t('ayuno.empezo_comer', 'Empezó')}
        ms={actual.inicio}
        alCambiar={(x) => setTramo({ ...actual, inicio: x })}
      />
      <HoraExacta
        rotulo={t('ayuno.termino_comer', 'Terminó')}
        ms={actual.fin}
        alCambiar={(x) => setTramo({ ...actual, fin: x })}
      />
      <Boton
        texto={t('ayuno.anotar_comida', 'Anotar comida de {m}', {
          m: minutosTexto((actual.fin - actual.inicio) / MIN),
        })}
        alTocar={() =>
          hacer(
            () => api.comidaPasada(new Date(actual.inicio).toISOString(), new Date(actual.fin).toISOString()),
            t('ayuno.hecho_pasada', 'Comida anotada.'),
          )
        }
      />
    </Acordeon>
  )
}

export const FilaAyuno: React.FC<{ a: AyunoServidor; hacer: Hacer; api: Api; alBorrar: () => void }> = ({
  a,
  hacer,
  api,
  alBorrar,
}) => {
  const t = useT()
  const c = useColores()
  const [inicio, setInicio] = useState(Date.parse(a.inicio))
  const [fin, setFin] = useState(Date.parse(a.fin ?? a.inicio))
  const horas = horasEntre(a.inicio, a.fin ?? a.inicio)
  const sucio = inicio !== Date.parse(a.inicio) || fin !== Date.parse(a.fin ?? a.inicio)
  const d = dia(Date.parse(a.inicio))
  return (
    <FilaEditable
      icono={cumplido(a) ? 'check' : 'luna'}
      texto={d}
      detalle={`${aHorasMin(horas)} / ${a.metaHoras} h`}
      colorDetalle={cumplido(a) ? c.recuperar : c.tinta2}
      etiqueta={t('ayuno.editar_x', 'Ayuno del {d}: {h}', { d, h: aHorasMin(horas) })}
      borrar={t('ayuno.borrar_x', 'Borrar el ayuno del {d}', { d })}
      alBorrar={alBorrar}
    >
      {(cerrar) => (
        <>
          <HoraExacta rotulo={t('ayuno.inicio', 'Inicio')} ms={inicio} alCambiar={setInicio} />
          <HoraExacta rotulo={t('ayuno.fin', 'Fin')} ms={fin} alCambiar={setFin} />
          <Texto tam="nota" color={c.tinta2}>
            {aHorasMin(Math.max(0, (fin - inicio) / 3_600_000))}
          </Texto>
          <Boton
            texto={t('ayuno.guardar_cambio', 'Guardar cambios')}
            clase="principal"
            inactivo={!sucio}
            alTocar={() => {
              cerrar()
              hacer(() => api.editarAyuno(a.id, new Date(inicio).toISOString(), new Date(fin).toISOString()))
            }}
          />
        </>
      )}
    </FilaEditable>
  )
}

export const Olvidado: React.FC<{
  comidas: Comida[]
  protocolo: Protocolo
  meta: number
  hacer: Hacer
  api: Api
}> = ({ comidas, protocolo, meta, hacer, api }) => {
  const t = useT()
  const c = useColores()
  const [atras, setAtras] = useState(0)
  const elegido = new Date()
  elegido.setDate(elegido.getDate() - atras)
  const sugerido = sugerirOlvidado(comidas, elegido, meta)
  const [tramo, setTramo] = useState<{ atras: number; inicio: number; fin: number } | null>(null)
  const actual =
    tramo?.atras === atras ? tramo : { atras, inicio: sugerido.inicio, fin: Math.min(sugerido.fin, Date.now()) }
  return (
    <Acordeon plano titulo={t('ayuno.olvidado', 'Anotar un ayuno que no registré')}>
      <Chips
        rotulo={t('ayuno.termino', 'Terminó')}
        valor={atras}
        opciones={[
          [0, t('fecha.hoy', 'Hoy')],
          [1, t('fecha.ayer', 'Ayer')],
          [2, t('fecha.anteayer', 'Anteayer')],
        ]}
        alElegir={setAtras}
      />
      {sugerido.desdeMarcas && tramo?.atras !== atras && (
        <Texto tam="nota" color={c.tinta2}>
          {t(
            'ayuno.desde_marcas',
            'Lo propongo con tus comidas anotadas: de la última del día anterior a la primera de ese día.',
          )}
        </Texto>
      )}
      <HoraExacta
        rotulo={t('ayuno.inicio', 'Inicio')}
        ms={actual.inicio}
        alCambiar={(x) => setTramo({ ...actual, inicio: x })}
      />
      <HoraExacta rotulo={t('ayuno.fin', 'Fin')} ms={actual.fin} alCambiar={(x) => setTramo({ ...actual, fin: x })} />
      <Boton
        texto={t('ayuno.anotar_olvidado', 'Anotar ayuno de {t}', {
          t: aHorasMin(Math.max(0, (actual.fin - actual.inicio) / 3_600_000)),
        })}
        alTocar={() =>
          hacer(() =>
            api.ayunoOlvidado(
              protocolo,
              meta,
              new Date(actual.inicio).toISOString(),
              new Date(actual.fin).toISOString(),
            ),
          )
        }
      />
    </Acordeon>
  )
}

export const Semana: React.FC<{ historial: AyunoServidor[]; meta: number }> = ({ historial, meta }) => {
  const c = useColores()
  const t = useT()
  const { horas, cumplidos } = semanaDeAyunos(historial)
  const techo = Math.max(meta, ...horas, 1)
  const ALTO = 96
  return (
    <Seccion titulo={t('ayuno.semana', 'Tu semana')}>
      <Texto tam="nota" color={c.tinta2}>
        {cumplidos === 1
          ? t('ayuno.cumplido1', '1 ayuno cumplido esta semana')
          : t('ayuno.cumplidos', '{n} ayunos cumplidos esta semana', { n: cumplidos })}
      </Texto>
      <View
        style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: ALTO + 24 }}
      >
        {horas.map((h, n) => (
          <View
            key={DIAS[n]}
            style={{ alignItems: 'center', gap: 4, flex: 1 }}
            accessibilityLabel={`${DIAS[n]}: ${Math.round(h)} h`}
          >
            <View
              style={{
                width: 22,
                height: Math.max(4, (h / techo) * ALTO),
                borderRadius: 11,
                overflow: 'hidden',
                backgroundColor: c.hundido,
              }}
            >
              {h > 0 && <Degradado colores={h >= meta ? COLORES : [c.linea, c.linea]} vertical radio={11} />}
            </View>
            <Texto tam="mini" color={c.tinta2}>
              {DIAS[n]}
            </Texto>
          </View>
        ))}
      </View>
    </Seccion>
  )
}
