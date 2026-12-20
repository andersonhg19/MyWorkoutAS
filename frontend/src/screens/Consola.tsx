import React, { useEffect, useMemo, useRef, useState } from 'react'

import { View, useWindowDimensions } from 'react-native'

import { Cinta, redondearA } from '@cinta'
import { Anillos, UnAnillo } from '@componentes/Anillos'
import { Boton } from '@componentes/Boton'
import { Control } from '@componentes/Control'
import { Dato } from '@componentes/Dato'
import { Mascota } from '@componentes/Mascota'
import { Aviso, Barra } from '@componentes/Panel'
import { Silueta, escalonesDe } from '@componentes/Silueta'
import { Stop } from '@componentes/Stop'
import { Texto } from '@componentes/Texto'
import { useCuenta } from '@contextos/Cuenta'
import { T, useT } from '@contextos/Idioma'
import { useAncha } from '@hooks/useAncha'
import { useAcompanar, useEstadoSesion } from '@hooks/useSesion'
import { aKm, aMiles, aReloj, aRitmo } from '@logica/formato'
import { Meta, parteDe, pasosDe, textoMeta } from '@logica/meta'
import { Intencion, Sesion, Tramo, duracionDe } from '@sesion'
import { PALETAS, RADIO, useColores } from '@tema'
import { decir } from '@utils/dispositivo'
import { mensajeDe } from '@utils/errores'

export const nombresDe = (t: T): Record<Intencion, string> => ({
  calentar: t('consola.calentar', 'Calentar'),
  caminar: t('consola.caminar', 'Caminar'),
  correr: t('consola.correr', 'Correr'),
  recuperar: t('consola.recuperar', 'Recuperar'),
  enfriar: t('consola.enfriar', 'Enfriar'),
})
/** Lo que dura la fiesta al cumplir la meta: la velocidad y el STOP nunca se tapan. */
const CELEBRA_MS = 3000
const PASO_VELOCIDAD = 0.5
const OLVIDAR_PEDIDO_MS = 8000

interface Props {
  sesion: Sesion
  cinta: Cinta
  nombre: string
  tramos: Tramo[]
  topes: { velMax: number; inclMax: number }
  voz: boolean
  aviso: string | null
  reconectando: boolean
  alTerminar: () => void
  alReconectar: () => void
  alConectarPulso: () => void
  meta?: Meta
  /** Para estimar los pasos por la zancada. */
  alturaCm?: number
}

export const Consola: React.FC<Props> = (p) => {
  const { perfil } = useCuenta()
  const { sesion, cinta, tramos, topes } = p
  const c = useColores()
  const t = useT()
  const NOMBRES = nombresDe(t)
  const { width, height } = useWindowDimensions()
  const e = useEstadoSesion(sesion)
  useAcompanar(sesion, p.voz)
  const [pedido, setPedido] = useState<{ v: number | null; i: number | null }>({ v: null, i: null })
  const [falla, setFalla] = useState<string | null>(null)

  const l = e.lectura
  useEffect(() => {
    if (pedido.v === null && pedido.i === null) return
    const r = setTimeout(() => setPedido({ v: null, i: null }), OLVIDAR_PEDIDO_MS)
    return () => clearTimeout(r)
  }, [pedido])

  const ancha = useAncha()
  const baja = !ancha && height < 780
  const andando = e.fase === 'andando'
  const quieta = l.velocidad === 0 && e.fase !== 'cuenta' && !e.deteniendo
  const total = duracionDe(tramos)
  const escalones = useMemo(() => escalonesDe(tramos), [tramos])
  const tramo = e.tramo === null || e.planTerminado ? null : tramos[e.tramo]
  const siguiente = e.tramo === null ? undefined : tramos.slice(e.tramo + 1).find((x) => !x.continua)
  const pasos = p.alturaCm
    ? e.pasos > 0
      ? Math.round(e.pasos)
      : pasosDe(sesion.muestras, p.alturaCm, e.segundos)
    : null
  const parte = p.meta
    ? parteDe(p.meta, { segundos: e.segundos, distanciaM: e.distanciaM, kcal: e.kcal, pasos: pasos ?? 0 })
    : 0
  const cumplida = useRef(false)
  const [celebra, setCelebra] = useState(false)
  useEffect(() => {
    if (!p.meta || parte < 1 || cumplida.current) return
    cumplida.current = true
    if (p.voz) decir(t('consola.voz_meta', '¡Meta cumplida! Sigue si quieres o termina cuando gustes.'))
    setCelebra(true)
  }, [parte, p.meta, p.voz, t])
  useEffect(() => {
    if (!celebra) return
    const r = setTimeout(() => setCelebra(false), CELEBRA_MS)
    return () => clearTimeout(r)
  }, [celebra])

  const intentar = (f: () => Promise<void>) => {
    setFalla(null)
    f().catch((x: unknown) => setFalla(mensajeDe(x, t('consola.no_respondio', 'La cinta no respondió'))))
  }
  const moverVelocidad = (paso: number) => {
    const lim = cinta.limites
    const v = redondearA((pedido.v ?? l.velocidad) + paso, lim.velPaso, lim.velMin, Math.min(lim.velMax, topes.velMax))
    setPedido((x) => ({ ...x, v }))
    intentar(() => sesion.ajustar({ velocidad: v }))
  }
  const moverInclinacion = (paso: number) => {
    const lim = cinta.limites
    const i = redondearA(
      (pedido.i ?? l.inclinacion) + paso,
      lim.inclPaso,
      lim.inclMin,
      Math.min(lim.inclMax, topes.inclMax),
    )
    setPedido((x) => ({ ...x, i }))
    intentar(() => sesion.ajustar({ inclinacion: i }))
  }

  if (e.fase === 'desconectada') {
    return (
      <View role="alert" style={{ flex: 1, backgroundColor: c.stop, padding: 32, justifyContent: 'center', gap: 24 }}>
        <Texto tam={ancha ? 72 : 44} peso="fuerte" color={c.sobreStop}>
          {t('consola.perdida', 'Perdimos la cinta')}
        </Texto>
        <Texto tam={ancha ? 32 : 24} color={c.sobreStop}>
          {t(
            'consola.perdida_que',
            'Usa el botón de parar de la máquina o la llave de seguridad. Al volver no cambiaremos la velocidad.',
          )}
        </Texto>
        {p.aviso && (
          <Texto tam={20} color={c.sobreStop}>
            {p.aviso}
          </Texto>
        )}
        <View style={{ flexDirection: 'row', gap: 16, flexWrap: 'wrap' }}>
          <Boton
            texto={p.reconectando ? t('cinta.conectando', 'Conectando…') : t('consola.reconectar', 'Volver a conectar')}
            inactivo={p.reconectando}
            alTocar={p.alReconectar}
            alto={72}
            tam={22}
          />
          <Boton
            texto={t('consola.terminar_guardar', 'Terminar y guardar')}
            alTocar={p.alTerminar}
            alto={72}
            tam={22}
          />
        </View>
      </View>
    )
  }

  const grande = ancha ? Math.min(150, height * 0.18) : baja ? 80 : 104
  const media = ancha ? Math.min(104, height * 0.13) : 56
  const rotulo = ancha ? 26 : 17
  const esfuerzo = e.pulso
    ? { rotulo: t('consola.pulso', 'Pulso'), valor: String(e.pulso) }
    : { rotulo: t('consola.ritmo', 'Ritmo por km'), valor: aRitmo(l.velocidad) }
  /* Anillos como el reloj: minutos activos, kcal, pasos y distancia. Manda la meta de este entreno; si no, la del día
     que puso la persona; sin ninguna, ese anillo no sale (no se inventan metas). Kcal y pasos son estimados. */
  const delDia = perfil?.entreno.metas
  const metaDe = (tipo: Meta['tipo'], delPerfil: number | undefined) =>
    p.meta?.tipo === tipo ? p.meta.valor : delPerfil
  const minutosMeta = total ? Math.round(total / 60) : metaDe('min', delDia?.minutosDia)
  const kcalMeta = metaDe('kcal', delDia?.kcalDia)
  const pasosMeta = metaDe('pasos', delDia?.pasosDia)
  const kmMeta = metaDe('km', delDia?.kmDia)
  /* Con plan o con meta de tiempo manda el reloj, como en FitShow; si no, los minutos a paso vivo o más. */
  const porTiempo = total > 0 || p.meta?.tipo === 'min'
  const minutos = (porTiempo ? e.segundos : e.segundosActivos) / 60
  const anillos: UnAnillo[] = [
    ...(minutosMeta
      ? [
          {
            nombre: porTiempo ? t('resumen.tiempo', 'Tiempo') : t('metas.minutos', 'Minutos activos'),
            texto: `${Math.floor(minutos)} / ${minutosMeta} min`,
            parte: minutos / minutosMeta,
            colores: PALETAS.anillos[0],
          },
        ]
      : []),
    ...(kcalMeta
      ? [
          {
            nombre: t('meta.kcal', 'Calorías'),
            texto: `≈ ${Math.round(e.kcal)} / ${kcalMeta} kcal`,
            parte: e.kcal / kcalMeta,
            colores: PALETAS.anillos[1],
          },
        ]
      : []),
    ...(pasosMeta && pasos !== null
      ? [
          {
            nombre: t('meta.pasos', 'Pasos'),
            texto: `≈ ${aMiles(pasos)} / ${aMiles(pasosMeta)}`,
            parte: pasos / pasosMeta,
            colores: PALETAS.anillos[2],
          },
        ]
      : []),
    ...(kmMeta
      ? [
          {
            nombre: t('resumen.distancia', 'Distancia'),
            texto: `${aKm(e.distanciaM)} / ${kmMeta} km`,
            parte: e.distanciaM / 1000 / kmMeta,
            colores: PALETAS.anillos[3],
          },
        ]
      : []),
  ]
  const cambio = aReloj(Math.ceil(e.restanTramo ?? 0))
  const tiempo = (
    <Dato rotulo={t('resumen.tiempo', 'Tiempo')} valor={aReloj(e.segundos)} tam={grande} tamRotulo={rotulo} />
  )
  const distancia = (
    <Dato
      rotulo={t('resumen.distancia', 'Distancia')}
      valor={aKm(e.distanciaM)}
      unidad="km"
      tam={ancha ? grande : media}
      tamRotulo={rotulo}
    />
  )
  const secundario =
    p.meta?.tipo === 'pasos' && pasos !== null ? (
      <Dato rotulo={t('consola.pasos', 'Pasos (estimados)')} valor={aMiles(pasos)} tam={media} tamRotulo={rotulo} />
    ) : p.meta?.tipo === 'kcal' ? (
      <Dato
        rotulo={t('meta.kcal', 'Calorías')}
        valor={String(Math.round(e.kcal))}
        unidad="kcal"
        tam={media}
        tamRotulo={rotulo}
      />
    ) : (
      <Dato {...esfuerzo} tam={media} tamRotulo={rotulo} />
    )
  const deLaMeta = p.meta && (
    <View style={{ gap: 6 }}>
      <Texto tam={ancha ? 22 : 16} peso="fuerte" color={parte >= 1 ? c.recuperar : c.tinta}>
        {parte >= 1
          ? t('consola.meta_ok', '¡Meta cumplida! {m}', { m: textoMeta(p.meta) })
          : t('consola.meta_va', 'Meta: {m} · {p} %', { m: textoMeta(p.meta), p: Math.floor(parte * 100) })}
      </Texto>
      <Barra parte={parte} descripcion={`Meta ${textoMeta(p.meta)}, ${Math.floor(parte * 100)} %`} />
    </View>
  )

  const datos = (
    <View style={{ flex: 1, padding: ancha ? 24 : 16, gap: 8, justifyContent: 'space-between' }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
        <Texto tam={ancha ? 22 : 16} peso="fuerte" numberOfLines={1} style={{ flexShrink: 1 }}>
          {baja && tramo
            ? t('consola.cambia_en', '{x}, cambia en {c}', { x: NOMBRES[tramo.intencion], c: cambio })
            : p.nombre}
        </Texto>
        <Texto tam={ancha ? 20 : 15} color={c.recuperar} role="status" style={{ flexShrink: 0 }}>
          {`● ${t('consola.conectada', 'Conectada')}`}
        </Texto>
      </View>
      {ancha ? (
        <>
          <View style={{ flexDirection: 'row', gap: 24 }}>
            {tiempo}
            {distancia}
            {celebra && (
              <View pointerEvents="none">
                <Mascota pose="celebra" tam={120} />
              </View>
            )}
          </View>
          <View style={{ flexDirection: 'row', gap: 24 }}>
            {secundario}
            {tramo ? (
              <Dato
                rotulo={t('consola.cambia', '{x}, cambia en', { x: NOMBRES[tramo.intencion] })}
                valor={cambio}
                tam={media}
                tamRotulo={rotulo}
              />
            ) : (
              <Dato
                rotulo={t('resumen.desnivel', 'Desnivel')}
                valor={String(Math.round(e.desnivelM))}
                unidad="m"
                tam={media}
                tamRotulo={rotulo}
              />
            )}
          </View>
        </>
      ) : (
        <>
          <Anillos anillos={anillos} tam={Math.min(width - 64, baja ? 200 : 250)}>
            <Dato
              rotulo={t('resumen.tiempo', 'Tiempo')}
              valor={aReloj(e.segundos)}
              tam={baja ? 44 : 56}
              tamRotulo={14}
              centro
            />
          </Anillos>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Dato
              rotulo={t('resumen.distancia', 'Distancia')}
              valor={aKm(e.distanciaM)}
              unidad="km"
              tam={36}
              tamRotulo={14}
              ficha
            />
            {p.meta?.tipo === 'pasos' && pasos !== null ? (
              <Dato
                rotulo={t('consola.pasos', 'Pasos (estimados)')}
                valor={aMiles(pasos)}
                tam={36}
                tamRotulo={14}
                ficha
              />
            ) : p.meta?.tipo === 'kcal' ? (
              <Dato
                rotulo={t('meta.kcal', 'Calorías')}
                valor={String(Math.round(e.kcal))}
                unidad="kcal"
                tam={36}
                tamRotulo={14}
                ficha
              />
            ) : (
              <Dato {...esfuerzo} tam={36} tamRotulo={14} ficha />
            )}
          </View>
          {tramo && !baja && (
            <Texto tam="destacado" peso="fuerte">
              {t('consola.cambia_en', '{x}, cambia en {c}', { x: NOMBRES[tramo.intencion], c: cambio })}
            </Texto>
          )}
          {!baja && l.velocidad > 0 && (
            <View style={{ alignItems: 'center' }} pointerEvents="none">
              <Mascota
                pose={celebra ? 'celebra' : 'corre'}
                tam={celebra ? 96 : 64}
                ritmo={celebra ? 1 : l.velocidad / 6}
              />
            </View>
          )}
        </>
      )}
      {deLaMeta}
      {tramos.length > 0 && !baja && (
        <View style={{ gap: 6 }}>
          <Silueta
            escalones={escalones}
            total={total}
            hecho={e.segundos}
            alto={ancha ? Math.min(120, height * 0.14) : 56}
            descripcion={`Perfil de esfuerzo, ${Math.round(total / 60)} minutos`}
          />
          <Texto tam={ancha ? 22 : 16} color={c.tinta2} numberOfLines={1}>
            {e.planTerminado
              ? t('consola.fin_plan', 'Plan terminado')
              : siguiente
                ? t('consola.sigue', 'Sigue: {x} a {v} km/h, {i} %', {
                    x: NOMBRES[siguiente.intencion].toLowerCase(),
                    v: siguiente.velocidad.toFixed(1),
                    i: siguiente.inclinacion,
                  })
                : t('consola.ultimo', 'Último tramo')}
          </Texto>
        </View>
      )}
      {(falla ?? p.aviso) && <Aviso texto={falla ?? p.aviso} />}
      {!e.pulso && quieta && (
        <Boton texto={t('consola.conectar_pulso', 'Conectar pulso')} clase="plano" alTocar={p.alConectarPulso} />
      )}
    </View>
  )

  const ajustable = andando && !e.deteniendo
  const controles = (
    <View
      style={[
        { backgroundColor: c.superficie, padding: ancha ? 24 : 12, gap: ancha ? 16 : 10 },
        ancha ? { width: 384 } : { borderTopLeftRadius: RADIO.panel, borderTopRightRadius: RADIO.panel },
      ]}
    >
      <View style={{ flexDirection: ancha ? 'column' : 'row', gap: 16, flexGrow: ancha ? 1 : 0 }}>
        <Control
          titulo={t('consola.velocidad', 'Velocidad')}
          unidad="km/h"
          valor={l.velocidad}
          pedido={pedido.v}
          decimales={1}
          alBajar={() => moverVelocidad(-PASO_VELOCIDAD)}
          alSubir={() => moverVelocidad(PASO_VELOCIDAD)}
          inactivo={!ajustable}
          ancho={ancha}
        />
        {cinta.limites.admiteInclinacion && (
          <Control
            titulo={t('consola.inclinacion', 'Inclinación')}
            unidad="%"
            valor={l.inclinacion}
            pedido={pedido.i}
            decimales={cinta.limites.inclPaso < 1 ? 1 : 0}
            alBajar={() => moverInclinacion(-1)}
            alSubir={() => moverInclinacion(1)}
            inactivo={!ajustable}
            ancho={ancha}
          />
        )}
      </View>
      {e.fase === 'lista' && (
        <Boton
          texto={t('hoy.empezar', 'Empezar')}
          clase="principal"
          alto={72}
          tam={26}
          alTocar={() => intentar(() => sesion.empezar())}
        />
      )}
      {e.fase === 'cuenta' && (
        <Boton
          texto={
            l.cuentaAtras
              ? t('consola.empieza_en', 'Empieza en {n}', { n: l.cuentaAtras })
              : t('consola.empezando', 'Empezando…')
          }
          alto={72}
          tam={26}
          inactivo
          alTocar={() => undefined}
        />
      )}
      {andando && (
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {e.aMano && (
            <Boton
              texto={t('consola.al_plan', 'Volver al plan')}
              alto={72}
              tam={20}
              style={{ flex: 1 }}
              inactivo={e.deteniendo}
              alTocar={() => intentar(() => sesion.volverAlPlan())}
            />
          )}
          <Boton
            texto={t('consola.pausa', 'Pausa')}
            alto={72}
            tam={e.aMano ? 20 : 26}
            style={{ flex: 1 }}
            inactivo={e.deteniendo}
            alTocar={() => intentar(() => sesion.pausar())}
          />
        </View>
      )}
      {e.fase === 'pausada' && (
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {!e.planTerminado && (
            <Boton
              texto={t('consola.seguir', 'Seguir')}
              clase="principal"
              alto={72}
              tam={22}
              style={{ flex: 1 }}
              inactivo={!quieta}
              alTocar={() => intentar(() => sesion.reanudar())}
            />
          )}
          <Boton
            texto={t('consola.terminar', 'Terminar')}
            clase={e.planTerminado ? 'principal' : 'normal'}
            alto={72}
            tam={22}
            style={{ flex: 1 }}
            inactivo={!quieta}
            alTocar={p.alTerminar}
          />
        </View>
      )}
      {e.fase === 'pausada' && !quieta && (
        <Texto tam="nota" color={c.tinta2} role="status" style={{ textAlign: 'center' }}>
          {t('consola.espera', 'Espera a que la banda pare: ahí se activan los botones.')}
        </Texto>
      )}
      {e.fase === 'lista' && quieta && (
        <Boton texto={t('comun.volver', 'Volver')} clase="plano" alTocar={p.alTerminar} />
      )}
      <Stop
        alto={ancha ? 112 : 88}
        deteniendo={e.deteniendo}
        quieta={quieta && e.fase !== 'lista'}
        alParar={() => intentar(() => sesion.parar())}
      />
    </View>
  )

  return (
    <View style={{ flex: 1, backgroundColor: c.fondo, flexDirection: ancha ? 'row' : 'column' }}>
      {datos}
      {controles}
      {e.sinConfirmarParada && (
        <View
          role="alert"
          style={{ position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: c.stop, padding: 24, gap: 4 }}
        >
          <Texto tam={28} peso="fuerte" color={c.sobreStop}>
            {t('consola.sin_parada', 'No pudimos confirmar la parada')}
          </Texto>
          <Texto tam={22} color={c.sobreStop}>
            {t('consola.usa_boton', 'Usa el botón de la máquina o la llave.')}
          </Texto>
        </View>
      )}
    </View>
  )
}
