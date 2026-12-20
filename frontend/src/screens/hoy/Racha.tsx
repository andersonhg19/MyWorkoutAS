/* La racha por días: la llama con su número, la semana, el calendario y los protectores que la salvan. */
import React, { useEffect, useMemo, useState } from 'react'

import { Image, Pressable, View } from 'react-native'

import { AnillosDelDia } from '@componentes/AnillosDelDia'
import { Boton } from '@componentes/Boton'
import { Cargando } from '@componentes/Cargando'
import { Hoja } from '@componentes/Hoja'
import { Icono } from '@componentes/Icono'
import { Llama } from '@componentes/Llama'
import { Mes } from '@componentes/Mes'
import { Aviso, Panel } from '@componentes/Panel'
import { SemanaPuntos } from '@componentes/SemanaPuntos'
import { Texto } from '@componentes/Texto'
import { useCuenta } from '@contextos/Cuenta'
import { useT } from '@contextos/Idioma'
import { useAccion } from '@hooks/useAccion'
import { useDatos } from '@hooks/useDatos'
import { useMenosMovimiento } from '@hooks/useMenosMovimiento'
import { ALTO, ANCHO_PUERTA, svgPuerta } from '@logica/chadacami'
import { aDia, aFecha, aHora, aMiles } from '@logica/formato'
import { NADA, metasDe } from '@logica/metas'
import type { MiSemana, RachaDias } from '@servicios/casa'
import { PALETAS, RADIO, useColores } from '@tema'

import { VALE_MS, traerLogros } from '../perfil/Logros'

const MESES = 12

const SIN_RACHA: RachaDias = {
  dias: 0,
  mejor: 0,
  protectores: 0,
  hoyHecho: false,
  hoyProtegido: false,
  metas: { minutos: null, kcal: null, pasos: null, km: null },
  metasDePartida: false,
  actividad: {},
  protegidos: [],
}
const rachaDe = (s: MiSemana | undefined) => s?.rachaDias ?? SIN_RACHA
const useSemana = () => useDatos('semana', (api) => api.miSemana())

const Protectores: React.FC<{ n: number }> = ({ n }) => {
  const c = useColores()
  const t = useT()
  return (
    <View
      accessible
      accessibilityLabel={t('racha.protectores', 'Protectores de racha: {n}', { n })}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 12,
        height: 40,
        borderRadius: RADIO.pastilla,
        backgroundColor: c.hundido,
      }}
    >
      <Icono nombre="escudo" color={n ? c.recuperar : c.tinta2} tam={22} />
      <Texto tam="destacado" peso="cifra">
        {String(n)}
      </Texto>
    </View>
  )
}

/** Como en Duolingo: lleno el día que cerró sus anillos, a medias el que no alcanzó y con escudo el protegido. */
const Calendario: React.FC<{ r: RachaDias; meta: number; abierta: boolean; alCerrar: () => void }> = ({
  r,
  meta,
  abierta,
  alCerrar,
}) => {
  const c = useColores()
  const t = useT()
  const protegidos = new Set(r.protegidos)
  const [dia, setDia] = useState(aFecha())
  const visto = r.actividad[dia]
  return (
    <Hoja
      abierta={abierta}
      titulo={
        r.dias === 1 ? t('racha.un_dia', '1 día de racha') : t('racha.n_dias', '{n} días de racha', { n: r.dias })
      }
      alCerrar={alCerrar}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Llama viva={r.dias > 0} tam={48} />
        <Texto style={{ flex: 1 }} color={c.tinta2}>
          {t('racha.mejor', 'La mejor: {n} días', { n: r.mejor })}
        </Texto>
        <Protectores n={r.protectores} />
      </View>
      <Mes
        mesesAtras={MESES}
        elegido={dia}
        alTocar={setDia}
        pintar={(fecha) => {
          const x = r.actividad[fecha]
          const d = aDia(fecha)
          if (x?.parte >= 100)
            return { colores: c.degradado, etiqueta: t('racha.dia_cerrado', '{d}: anillos cerrados', { d }) }
          if (protegidos.has(fecha))
            return {
              colores: PALETAS.ayuno,
              icono: 'escudo',
              tinta: c.sobreFoto,
              etiqueta: t('racha.dia_protegido', '{d}: protegido', { d }),
            }
          return x
            ? { parte: x.parte / 100, etiqueta: t('racha.dia_parte', '{d}: {p} % de los anillos', { d, p: x.parte }) }
            : { etiqueta: t('racha.dia_no', '{d}: sin actividad', { d }) }
        }}
      />
      <Texto peso="fuerte" style={{ textAlign: 'center' }}>
        {visto
          ? [
              aDia(dia),
              `${visto.minutos} min`,
              ...(visto.kcal ? [`${visto.kcal} kcal`] : []),
              ...(visto.pasos ? [`${aMiles(visto.pasos)} ${t('meta.pasos', 'Pasos').toLowerCase()}`] : []),
              ...(visto.km ? [`${visto.km}\u00a0km`] : []),
            ].join(' · ')
          : t('racha.dia_no', '{d}: sin actividad', { d: aDia(dia) })}
      </Texto>
      <Texto tam="nota" color={c.tinta2}>
        {t(
          'racha.regla_anillos',
          'Cierra tus anillos {n} días por semana y la racha sigue: los demás son de descanso. Si te falta un día, lo cubre un protector. Cada medalla te da uno.',
          { n: meta },
        )}
      </Texto>
    </Hoja>
  )
}

/** El bloque contador de Hoy: se toca y se abre el calendario. */
export const BloqueRacha: React.FC<{ ir: (r: string) => void }> = ({ ir }) => {
  const c = useColores()
  const t = useT()
  const [abierta, setAbierta] = useState(false)
  const { dato: s, deAntes, cargando, error, recargar } = useSemana()
  /* Las medallas nuevas traen protectores: cuando el servidor los anota, se vuelve a pedir la cuenta. */
  const { dato: logros } = useDatos('logros', traerLogros, VALE_MS)
  const nuevos = logros?.protectoresNuevos ?? 0
  useEffect(() => {
    if (nuevos > 0) void recargar()
  }, [nuevos, recargar])
  if (!s) {
    return (
      <Panel>
        {cargando && <Cargando />}
        <Aviso
          tipo="error"
          texto={error}
          accion={{ texto: t('comun.reintentar', 'Reintentar'), alTocar: () => void recargar() }}
        />
      </Panel>
    )
  }
  const r = rachaDe(s)
  const hoy = (new Date(`${s.hoy}T12:00:00`).getDay() + 6) % 7
  const lunes = new Date(`${s.semana.lunes}T12:00:00`).getTime()
  const protegidos = r.protegidos.map((f) => Math.round((Date.parse(`${f}T12:00:00`) - lunes) / 864e5))
  const cumplidos = Array.from(
    { length: 7 },
    (_, n) => (r.actividad[aFecha(new Date(lunes + n * 864e5))]?.parte ?? 0) >= 100,
  )
  return (
    <Panel style={{ padding: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('racha.abrir', 'Racha: {n} días. Ver el calendario', { n: r.dias })}
          onPress={() => setAbierta(true)}
          style={({ pressed }) => ({
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            opacity: pressed ? 0.75 : 1,
          })}
        >
          <Llama viva={r.dias > 0} tam={44} />
          <View style={{ flex: 1 }}>
            <Texto tam="cifraM" peso="cifra" style={{ lineHeight: 42 }}>
              {String(r.dias)}
            </Texto>
            <Texto tam="nota" color={c.tinta2}>
              {r.dias === 1 ? t('racha.dia', 'día de racha') : t('racha.dias', 'días de racha')}
            </Texto>
          </View>
          <Icono nombre="chevron" color={c.tinta2} tam={20} />
        </Pressable>
        <Protectores n={r.protectores} />
      </View>
      <AnillosDelDia metas={metasDe(r.metas)} hecho={r.actividad[s.hoy] ?? NADA} alEditar={() => ir('perfil/metas')} />
      <SemanaPuntos minutos={s.minutosPorDia} hoy={hoy} protegidos={protegidos} cumplidos={cumplidos} />
      <Texto tam="nota" color={c.tinta2} style={{ textAlign: 'center' }}>
        {s.pausa
          ? t('racha.pausa', 'Tu racha está en pausa.')
          : t('hoy.llevas_semana', '{dias} de {meta} días esta semana', { dias: s.semana.dias, meta: s.semana.meta })}
      </Texto>
      {deAntes && (
        <Texto tam="mini" color={c.tinta2} style={{ textAlign: 'center' }}>
          {t('comun.actualizado', 'Actualizado a las {hora}', { hora: aHora(deAntes) })}
        </Texto>
      )}
      <Calendario r={r} meta={s.semana.meta} abierta={abierta} alCerrar={() => setAbierta(false)} />
    </Panel>
  )
}

/** Cada vez que se abre es una imagen nueva: así la escena empieza desde el principio. */
let escena = 0
const SinProtectores: React.FC<{ alCerrar: () => void; alVerMedallas: () => void }> = ({ alCerrar, alVerMedallas }) => {
  const t = useT()
  const c = useColores()
  const menos = useMenosMovimiento()
  const uri = useMemo(() => {
    escena += 1
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`${svgPuerta(c.ropa, menos)}<!--${escena}-->`)}`
  }, [c.ropa, menos])
  return (
    <Hoja abierta titulo={t('racha.sin_titulo', 'No te quedan protectores')} alCerrar={alCerrar}>
      <Image
        source={{ uri }}
        accessibilityLabel={t('racha.sin_escena', 'Chadacami te mira triste y se va por la puerta')}
        style={{ width: '100%', maxWidth: 360, aspectRatio: ANCHO_PUERTA / ALTO, alignSelf: 'center' }}
        resizeMode="contain"
      />
      <Texto style={{ textAlign: 'center' }}>
        {t('racha.sin_texto_anillos', 'Se ganan con medallas. Hoy toca cerrar los anillos.')}
      </Texto>
      <Boton texto={t('racha.sin_vamos', 'Está bien, me muevo')} clase="principal" alTocar={alCerrar} />
      <Boton texto={t('racha.ver_medallas', 'Ver mis medallas')} clase="plano" alTocar={alVerMedallas} />
    </Hoja>
  )
}

/** En el plan del día: guardar la racha cuando hoy no se puede entrenar. */
export const UsarProtector: React.FC<{ ir: (r: string) => void }> = ({ ir }) => {
  const t = useT()
  const c = useColores()
  const { api } = useCuenta()
  const { dato: s, poner } = useSemana()
  const { hacer, ocupado, falla } = useAccion()
  const [abierta, setAbierta] = useState(false)
  const r = rachaDe(s)
  if (!api || !s || r.hoyHecho) return null
  const cerrar = () => setAbierta(false)
  if (r.hoyProtegido) {
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <Icono nombre="escudo" color={c.recuperar} tam={22} />
        <Texto style={{ flex: 1 }}>{t('racha.hoy_protegido', 'Hoy está protegido')}</Texto>
        <Boton
          texto={t('racha.devolver', 'Devolver')}
          clase="plano"
          alto={44}
          inactivo={ocupado}
          alTocar={() => void hacer(() => api.devolverProtector().then(poner))}
        />
      </View>
    )
  }
  return (
    <>
      <Aviso texto={falla} />
      <Boton
        icono="escudo"
        texto={t('racha.usar', 'Usar protector de racha')}
        etiqueta={t('racha.usar_n', 'Usar protector de racha. Tienes {n}', { n: r.protectores })}
        clase="plano"
        tam={16}
        alto={48}
        alTocar={() => setAbierta(true)}
      />
      {abierta && r.protectores > 0 && (
        <Hoja abierta titulo={t('racha.usar_pregunta', '¿Proteger el día de hoy?')} alCerrar={cerrar}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Protectores n={r.protectores} />
            <Texto style={{ flex: 1 }}>
              {t('racha.usar_texto', 'Gastas uno y hoy descansas sin perder la racha.')}
            </Texto>
          </View>
          <Boton
            texto={t('racha.usar_si', 'Sí, protegerlo')}
            clase="principal"
            inactivo={ocupado}
            alTocar={() => void hacer(() => api.usarProtector().then(poner), cerrar)}
          />
          <Boton texto={t('comun.cancelar', 'Cancelar')} clase="plano" alTocar={cerrar} />
        </Hoja>
      )}
      {abierta && r.protectores === 0 && (
        <SinProtectores
          alCerrar={cerrar}
          alVerMedallas={() => {
            cerrar()
            ir('perfil/logros')
          }}
        />
      )}
    </>
  )
}
