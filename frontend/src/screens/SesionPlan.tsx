/* Como FitShow: abrir una sesión del plan, ver cada tramo y cambiarlo (duración, velocidad, inclinación, vueltas),
 * o ajustar solo la de hoy si la persona está cansada, tiene poco tiempo o quiere más. El plan original nunca
 * se pierde: se guardan solo los cambios y «Volver al original» los borra. */
import React, { useMemo, useState } from 'react'

import { Pressable, View } from 'react-native'

import { hayBluetooth } from '@cinta'
import { Boton } from '@componentes/Boton'
import { Aviso, Opciones, Pagina, Panel } from '@componentes/Panel'
import { PerfilTramos } from '@componentes/PerfilTramos'
import { Silueta, escalonesDe } from '@componentes/Silueta'
import { Texto } from '@componentes/Texto'
import { useCuenta } from '@contextos/Cuenta'
import { useT } from '@contextos/Idioma'
import { LIMITES_VISTA, PERSONA_MEDIA } from '@logica/entrenos'
import { aFecha } from '@logica/formato'
import { MiPlan, empezarPlan, perfilDeEntreno, sesionQueToca, sesionRetocada } from '@logica/miPlan'
import { limitesDeUso, topeDeSalud } from '@logica/propuesta'
import {
  Cambio,
  DURACION,
  INCL,
  Rapido,
  VEL,
  claveSesion,
  conCambios,
  rapidoDeHoy,
  sumarCambio,
} from '@logica/retoques'
import { Paso, Tramo, aplanar, duracionDe } from '@sesion'
import { RADIO, useColores } from '@tema'

import { IdPlan, NivelPlan, PLANES, planDe } from '../planes'
import type { Comun } from './comun'

export const rutaSesion = (id: IdPlan, nivel: NivelPlan, semana: number, sesion: number) =>
  `planes/sesion~${id}~${nivel}~${semana}~${sesion}`

/** De «sesion~id~nivel~semana~sesion» a sus partes; null si no es válida. */
export const leerRutaSesion = (sub: string) => {
  const [, id, nivel, semana, sesion] = sub.split('~')
  const plan = PLANES.find((p) => p.id === id)
  const s = Number(semana)
  const n = Number(sesion)
  if (!plan || !plan.niveles.includes(nivel as NivelPlan) || !(s >= 1) || !(n >= 1)) return null
  return { id: plan.id, nivel: nivel as NivelPlan, semana: s, sesion: n }
}

const menor = (...n: (number | undefined)[]) => {
  const hay = n.filter((x): x is number => x !== undefined)
  return hay.length ? Math.min(...hay) : undefined
}
const reloj = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`
const coma = (x: number, d = 1) => x.toFixed(d).replace('.', ',')

const NOMBRE_INTENCION: Record<string, string> = {
  calentar: 'Calentar',
  caminar: 'Caminar',
  correr: 'Correr',
  recuperar: 'Recuperar',
  enfriar: 'Enfriar',
}

/** Lo que importa antes de subirse: tiempo, distancia, desnivel y la cuesta media. */
export const totalesDe = (tramos: Tramo[]) => {
  let km = 0
  let subida = 0
  let inclPorS = 0
  for (const t of tramos) {
    const s = t.hasta - t.desde
    const k = (t.velocidad * s) / 3600
    km += k
    subida += k * 10 * t.inclinacion
    inclPorS += t.inclinacion * s
  }
  const total = duracionDe(tramos)
  return { segundos: total, km, subida: Math.round(subida), inclMedia: total ? inclPorS / total : 0 }
}

const Ajustador: React.FC<{
  rotulo: string
  texto: string
  alBajar?: () => void
  alSubir?: () => void
}> = ({ rotulo, texto, alBajar, alSubir }) => {
  const boton = (signo: string, accion: string, f?: () => void) => (
    <Boton
      texto={signo}
      etiqueta={`${accion} ${rotulo.toLowerCase()}`}
      inactivo={!f}
      alTocar={() => f?.()}
      alto={48}
      style={{ width: 52, paddingHorizontal: 0 }}
    />
  )
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Texto style={{ flex: 1 }}>{rotulo}</Texto>
      {boton('−', 'Bajar', alBajar)}
      <Texto peso="fuerte" style={{ width: 96, textAlign: 'center' }}>
        {texto}
      </Texto>
      {boton('+', 'Subir', alSubir)}
    </View>
  )
}

interface FilaProps {
  paso: Exclude<Paso, { type: 'repeat' }>
  ruta: string
  editable: boolean
  abierta: boolean
  hermanos: number
  indice: number
  alAbrir: () => void
  alCambiar: (c: Cambio) => void
}

const FilaPaso: React.FC<FilaProps> = ({ paso, ruta, editable, abierta, hermanos, indice, alAbrir, alCambiar }) => {
  const c = useColores()
  const t = useT()
  const v = paso.type === 'steady' ? paso.speed : paso.to.speed
  const i = paso.type === 'steady' ? (paso.incline ?? 0) : (paso.to.incline ?? 0)
  const nombre = NOMBRE_INTENCION[paso.intent] ?? paso.intent
  const detalle =
    paso.type === 'steady'
      ? `${reloj(paso.duration)} · ${coma(v)} km/h · ${coma(i, i % 1 ? 1 : 0)} %`
      : `${reloj(paso.duration)} · ${coma(paso.from.speed)}→${coma(v)} km/h · ${paso.from.incline ?? 0}→${i} %`
  const set = (x: { s?: number; v?: number; i?: number }) => alCambiar({ p: ruta, ...x })
  const r = (x: number) => Number(x.toFixed(2))
  return (
    <View style={{ borderRadius: RADIO.control, backgroundColor: abierta ? c.hundido : 'transparent' }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${nombre}: ${detalle}`}
        accessibilityState={{ expanded: abierta }}
        onPress={editable ? alAbrir : undefined}
        disabled={!editable}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, minHeight: 48 }}
      >
        <View
          style={{ width: 6, alignSelf: 'stretch', borderRadius: 3, backgroundColor: i > 0 ? c.accion : c.linea }}
        />
        <View style={{ flex: 1 }}>
          <Texto peso="fuerte">{nombre}</Texto>
          <Texto tam={15} color={c.tinta2}>
            {detalle}
          </Texto>
        </View>
        {editable && (
          <Texto color={c.accion} tam={15}>
            {abierta ? t('comun.cerrar', 'Cerrar') : '✎'}
          </Texto>
        )}
      </Pressable>
      {abierta && (
        <View style={{ gap: 8, padding: 10, paddingTop: 0 }}>
          <Ajustador
            rotulo={t('sesion.duracion', 'Duración')}
            texto={reloj(paso.duration)}
            alBajar={paso.duration > DURACION.min ? () => set({ s: paso.duration - DURACION.paso * 2 }) : undefined}
            alSubir={paso.duration < DURACION.max ? () => set({ s: paso.duration + DURACION.paso * 2 }) : undefined}
          />
          <Ajustador
            rotulo={paso.type === 'ramp' ? t('sesion.vel_hasta', 'Velocidad final') : t('sesion.vel', 'Velocidad')}
            texto={`${coma(v)} km/h`}
            alBajar={v > VEL.min ? () => set({ v: r(v - VEL.paso) }) : undefined}
            alSubir={v < VEL.max ? () => set({ v: r(v + VEL.paso) }) : undefined}
          />
          <Ajustador
            rotulo={
              paso.type === 'ramp' ? t('sesion.incl_hasta', 'Inclinación final') : t('sesion.incl', 'Inclinación')
            }
            texto={`${coma(i, i % 1 ? 1 : 0)} %`}
            alBajar={i > INCL.min ? () => set({ i: r(i - INCL.paso) }) : undefined}
            alSubir={i < INCL.max ? () => set({ i: r(i + INCL.paso) }) : undefined}
          />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
            <Boton
              texto={t('sesion.duplicar', 'Duplicar')}
              etiqueta={t('sesion.duplicar_x', 'Duplicar {x}', { x: nombre })}
              clase="plano"
              alto={44}
              alTocar={() => alCambiar({ p: ruta, dup: 1 })}
            />
            <Boton
              texto="↑"
              etiqueta={t('sesion.subir_x', 'Mover {x} antes', { x: nombre })}
              clase="plano"
              alto={44}
              inactivo={indice === 0}
              alTocar={() => alCambiar({ p: ruta, mv: -1 })}
            />
            <Boton
              texto="↓"
              etiqueta={t('sesion.bajar_x', 'Mover {x} después', { x: nombre })}
              clase="plano"
              alto={44}
              inactivo={indice === hermanos - 1}
              alTocar={() => alCambiar({ p: ruta, mv: 1 })}
            />
            <Boton
              texto={t('sesion.quitar', 'Quitar')}
              etiqueta={t('sesion.quitar_x', 'Quitar {x}', { x: nombre })}
              clase="plano"
              alto={44}
              inactivo={hermanos <= 1}
              alTocar={() => alCambiar({ p: ruta, del: 1 })}
            />
          </View>
        </View>
      )}
    </View>
  )
}

export const SesionPlan: React.FC<Comun & { sub: string }> = ({ sub, entrenando: e, ajustes, ir }) => {
  const { perfil, guardarPlan } = useCuenta()
  const c = useColores()
  const t = useT()
  const datos = leerRutaSesion(sub)
  const hoy = aFecha()
  const persona = useMemo(() => (perfil ? perfilDeEntreno(perfil) : PERSONA_MEDIA), [perfil])
  const enCurso = perfil?.plan && !perfil.plan.terminado ? perfil.plan : null
  const mio = datos && enCurso?.id === datos.id && enCurso.nivel === datos.nivel ? enCurso : null
  const clave = datos ? claveSesion(datos.semana, datos.sesion) : ''
  const guardados = mio?.retoques?.e?.[clave] ?? []
  const [borrador, setBorrador] = useState<Cambio[]>(guardados)
  const [editando, setEditando] = useState(false)
  const [abierta, setAbierta] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [minCorto, setMinCorto] = useState(mio?.retoques?.hoy?.min ?? 20)
  if (!datos) {
    return (
      <Pagina
        titulo={t('menu.planes', 'Planes')}
        alVolver={{ texto: t('menu.planes', 'Planes'), ir: () => ir('planes') }}
      >
        <Texto>{t('sesion.no_existe', 'Esa sesión ya no existe.')}</Texto>
      </Pagina>
    )
  }
  const plan = planDe(datos.id)
  const esHoy = !!mio && datos.semana === mio.semana && sesionQueToca(mio, persona.diasPorSemana) === datos.sesion
  const base: MiPlan = mio ?? empezarPlan(datos.id, datos.nivel, hoy)
  const tope = {
    maxMinutos: perfil ? persona.minutosPorSesion : undefined,
    topeZona: perfil ? topeDeSalud(perfil) : undefined,
  }
  const ajuste = esHoy && mio ? { ...mio.ajuste, ...(mio.hechas.length === 0 ? mio.ajustePrimera : undefined) } : {}
  const limites = limitesDeUso(ajustes, e.cinta?.limites)
  const conEstos = (cambios: Cambio[]) =>
    sesionRetocada(
      { ...base, retoques: { ...base.retoques, e: { ...(base.retoques?.e ?? {}), [clave]: cambios } } },
      datos.semana,
      datos.sesion,
      persona,
      limites,
      {
        ...ajuste,
        maxMinutos: menor(ajuste.maxMinutos, tope.maxMinutos),
        topeZona: tope.topeZona ?? ajuste.topeZona,
      },
      esHoy ? hoy : undefined,
    )
  const sesion = conEstos(borrador)
  const { tramos, recortado } = aplanar(sesion, e.cinta?.limites ?? LIMITES_VISTA, ajustes)
  const tot = totalesDe(tramos)
  const sucio = JSON.stringify(borrador) !== JSON.stringify(guardados)
  const rapido = esHoy ? rapidoDeHoy(mio?.retoques, hoy) : undefined
  const puede = !e.conectando && (!!e.cinta || hayBluetooth())

  const cambiar = (x: Cambio) => {
    setError(null)
    setBorrador((b) => sumarCambio(b, x))
    if ('del' in x) setAbierta(null)
  }
  const guardar = async (cambios: Cambio[]) => {
    if (!mio) return
    const r = conCambios(mio.retoques, clave, cambios)
    if (!r) {
      setError(t('sesion.demasiados', 'Son demasiados cambios. Vuelve al original en alguna sesión y prueba de nuevo.'))
      return
    }
    await guardarPlan({ ...mio, retoques: r })
    setBorrador(cambios)
    setEditando(false)
    setAbierta(null)
  }
  const ponerRapido = (k: Rapido | 'normal', min = minCorto) => {
    if (!mio) return
    const { hoy: _, ...resto } = mio.retoques ?? {}
    const retoques = k === 'normal' ? resto : { ...resto, hoy: { f: hoy, k, ...(k === 'corto' && { min }) } }
    void guardarPlan({ ...mio, retoques })
  }

  const filas = (pasos: Paso[], prefijo = ''): React.ReactNode[] =>
    pasos.map((p, n) => {
      const ruta = `${prefijo}${n}`
      if (p.type === 'repeat') {
        return (
          <View
            key={ruta}
            style={{ borderWidth: 1, borderColor: c.linea, borderRadius: RADIO.control, padding: 6, gap: 4 }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 6 }}>
              <Texto peso="fuerte" style={{ flex: 1 }}>
                {t('sesion.repetir', 'Repetir ×{n}', { n: p.times })}
              </Texto>
              {editando && (
                <>
                  <Boton
                    texto="−"
                    etiqueta={t('sesion.menos_vueltas', 'Una vuelta menos')}
                    alto={44}
                    inactivo={p.times <= 1}
                    alTocar={() => cambiar({ p: ruta, x: p.times - 1 })}
                    style={{ width: 48, paddingHorizontal: 0 }}
                  />
                  <Boton
                    texto="+"
                    etiqueta={t('sesion.mas_vueltas', 'Una vuelta más')}
                    alto={44}
                    inactivo={p.times >= 30}
                    alTocar={() => cambiar({ p: ruta, x: p.times + 1 })}
                    style={{ width: 48, paddingHorizontal: 0 }}
                  />
                </>
              )}
            </View>
            {p.steps.map((q, m) =>
              q.type === 'repeat' ? null : (
                <FilaPaso
                  key={`${ruta}.${m}`}
                  paso={q}
                  ruta={`${ruta}.${m}`}
                  editable={editando}
                  abierta={abierta === `${ruta}.${m}`}
                  hermanos={p.steps.length}
                  indice={m}
                  alAbrir={() => setAbierta(abierta === `${ruta}.${m}` ? null : `${ruta}.${m}`)}
                  alCambiar={cambiar}
                />
              ),
            )}
          </View>
        )
      }
      return (
        <FilaPaso
          key={ruta}
          paso={p}
          ruta={ruta}
          editable={editando}
          abierta={abierta === ruta}
          hermanos={pasos.length}
          indice={n}
          alAbrir={() => setAbierta(abierta === ruta ? null : ruta)}
          alCambiar={cambiar}
        />
      )
    })

  return (
    <Pagina
      titulo={t('sesion.titulo', 'Semana {s} · sesión {n}', { s: datos.semana, n: datos.sesion })}
      alVolver={{ texto: plan.nombre, ir: () => ir(`planes/${plan.id}`) }}
    >
      <Panel destacado>
        <Texto tam={15} color={c.tinta2}>
          {plan.nombre}
        </Texto>
        <PerfilTramos tramos={tramos} descripcion={t('sesion.perfil', 'Velocidad e inclinación de cada tramo')} />
        <Silueta
          escalones={escalonesDe(tramos)}
          total={tot.segundos}
          alto={36}
          descripcion={t('sesion.esfuerzo', 'Esfuerzo a lo largo de la sesión')}
        />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {[
            [t('sesion.tiempo', 'Tiempo'), `${Math.round(tot.segundos / 60)} min`],
            [t('sesion.distancia', 'Distancia'), `≈ ${coma(tot.km, 2)} km`],
            [t('sesion.subida', 'Subida'), `≈ ${tot.subida} m`],
            [t('sesion.incl_media', 'Cuesta media'), `${coma(tot.inclMedia)} %`],
          ].map(([r, v]) => (
            <View
              key={r}
              style={{
                flexGrow: 1,
                minWidth: 120,
                padding: 10,
                borderRadius: RADIO.control,
                backgroundColor: c.hundido,
              }}
            >
              <Texto tam={13} color={c.tinta2}>
                {r}
              </Texto>
              <Texto peso="fuerte" tam={20}>
                {v}
              </Texto>
            </View>
          ))}
        </View>
        {recortado && (
          <Texto tam={15} color={c.aviso}>
            {t(
              'entreno.ajustado_largo',
              'Algún tramo pide más de lo que permiten tus límites o la cinta: se hará con el máximo permitido.',
            )}
          </Texto>
        )}
        {mio && esHoy && (
          <Boton
            texto={e.conectando ? t('cinta.conectando', 'Conectando…') : t('hoy.empezar', 'Empezar')}
            clase="principal"
            alto={60}
            inactivo={!puede || sucio}
            alTocar={() => void e.empezar(sesion)}
          />
        )}
      </Panel>

      {mio && esHoy && (
        <Panel titulo={t('sesion.hoy_como', '¿Cómo llegas hoy?')}>
          <Opciones
            valor={rapido?.k ?? 'normal'}
            opciones={[
              ['normal', t('sesion.normal', 'Normal')],
              ['cansado', t('sesion.cansado', 'Cansado')],
              ['corto', t('sesion.corto', 'Poco tiempo')],
              ['duro', t('sesion.duro', 'Con ganas')],
            ]}
            alElegir={(k) => ponerRapido(k)}
          />
          {rapido?.k === 'corto' && (
            <Opciones
              valor={minCorto}
              opciones={[
                [15, '15 min'],
                [20, '20 min'],
                [30, '30 min'],
              ]}
              alElegir={(m) => {
                setMinCorto(m)
                ponerRapido('corto', m)
              }}
            />
          )}
          <Texto tam={15} color={c.tinta2}>
            {rapido?.k === 'cansado'
              ? t('sesion.cansado_txt', 'Hoy va un 10 % más suave, más corta y con 2 puntos menos de cuesta. Solo hoy.')
              : rapido?.k === 'corto'
                ? t(
                    'sesion.corto_txt',
                    'Hoy se recorta el bloque principal; calentar y enfriar se mantienen. Solo hoy.',
                  )
                : rapido?.k === 'duro'
                  ? t('sesion.duro_txt', 'Hoy un 5 % más rápido, sin pasar el tope de tu nivel. Solo hoy.')
                  : t('sesion.normal_txt', 'Si hoy no es tu día, ajústala aquí. Mañana vuelve a lo normal.')}
          </Texto>
        </Panel>
      )}

      <Panel titulo={t('sesion.tramos', 'Tramos')}>
        {guardados.length > 0 && !editando && (
          <View style={{ gap: 4 }}>
            <Texto tam={15} color={c.accion}>
              {t('sesion.tu_version', 'Tu versión de esta sesión · {n} cambios', { n: guardados.length })}
            </Texto>
            {(sesion.retoque?.descartados ?? 0) > 0 && (
              <Texto tam={15} color={c.aviso}>
                {t('sesion.no_aplica', 'Algún cambio ya no encaja con el plan y no se aplicó.')}
              </Texto>
            )}
          </View>
        )}
        {(sesion.retoque?.topados ?? 0) > 0 && (
          <Texto tam={15} color={c.aviso}>
            {t('sesion.topado', 'Bajamos la velocidad de {n} tramos para no pasar el esfuerzo máximo de tu nivel.', {
              n: sesion.retoque?.topados ?? 0,
            })}
          </Texto>
        )}
        {filas(sesion.steps)}
        {!mio && (
          <Texto tam={15} color={c.tinta2}>
            {t('sesion.solo_ver', 'Para cambiar las sesiones, primero sigue este plan.')}
          </Texto>
        )}
        <Aviso texto={error} />
        {mio && !editando && <Boton texto={t('sesion.editar', 'Editar tramos')} alTocar={() => setEditando(true)} />}
        {mio && editando && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Boton
              texto={t('sesion.guardar', 'Guardar mis cambios')}
              clase="principal"
              inactivo={!sucio}
              style={{ flexGrow: 1 }}
              alTocar={() => void guardar(borrador)}
            />
            <Boton
              texto={t('sesion.descartar', 'Descartar')}
              clase="plano"
              alTocar={() => {
                setBorrador(guardados)
                setEditando(false)
                setAbierta(null)
                setError(null)
              }}
            />
          </View>
        )}
        {mio && guardados.length > 0 && !editando && (
          <Boton texto={t('sesion.original', 'Volver al original')} clase="plano" alTocar={() => void guardar([])} />
        )}
      </Panel>
    </Pagina>
  )
}
