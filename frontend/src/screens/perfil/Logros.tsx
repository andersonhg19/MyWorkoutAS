import React, { useEffect, useState } from 'react'

import { Pressable, View } from 'react-native'

import { Cargando } from '@componentes/Cargando'
import { Icono } from '@componentes/Icono'
import { Medalla } from '@componentes/Medalla'
import { Aviso, Barra, Pagina, Panel } from '@componentes/Panel'
import { Texto } from '@componentes/Texto'
import { Vacio } from '@componentes/Vacio'
import { useCuenta } from '@contextos/Cuenta'
import { useT } from '@contextos/Idioma'
import { useDatos } from '@hooks/useDatos'
import { escribir, leer } from '@logica/almacen'
import { Datos, Logro, corto, logrosDe, medallasDe, medallasNuevas, proxima } from '@logica/logros'
import type { ApiCasa } from '@servicios/casa'
import { RADIO, useColores } from '@tema'

/** Todo lo necesario para calcularlos. El historial se trae entero (pocas páginas para dos personas). */
export const traerLogros = async (api: ApiCasa): Promise<Datos> => {
  const [semana, ayunos, medidas, primera] = await Promise.all([
    api.miSemana(),
    api.ayunos().catch(() => null),
    api.medidas().catch(() => []),
    api.historial(0),
  ])
  const resto = await Promise.all(
    Array.from({ length: Math.min(primera.totalPages, 25) - 1 }, (_, i) => api.historial(i + 1)),
  )
  return {
    semana,
    ayunos: ayunos?.historial ?? [],
    medidas,
    sesiones: [primera, ...resto].flatMap((p) => p.content),
  }
}

export const MedallaDe: React.FC<{ l: Logro; tam?: number }> = ({ l, tam }) => {
  const meta = l.logrado ?? l.siguiente ?? 0
  return (
    <Medalla
      forma={l.familia.forma}
      colores={l.familia.colores}
      cifra={corto(meta)}
      unidad={l.familia.unidad}
      ganada={l.logrado !== null}
      tam={tam}
      descripcion={l.familia.rotulo.replace('{n}', String(meta))}
    />
  )
}

/** Para Perfil: la mejor medalla y cuántas llevas, como la tarjeta de Premios de Apple. */
export const TarjetaLogros: React.FC<{ alTocar: () => void }> = ({ alTocar }) => {
  const t = useT()
  const c = useColores()
  const { dato } = useDatos('logros', traerLogros)
  if (!dato) return null
  const l = logrosDe(dato)
  const n = medallasDe(l)
  const mejor = [...l].filter((x) => x.logrado !== null).sort((a, b) => b.parte - a.parte)[0] ?? l[0]
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('logros.titulo', 'Logros')}
      onPress={alTocar}
      style={({ pressed }) => ({
        backgroundColor: c.superficie,
        borderRadius: RADIO.panel,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <MedallaDe l={mejor} tam={84} />
      <View style={{ flex: 1, gap: 2 }}>
        <Texto tam="destacado" peso="fuerte">
          {t('logros.titulo', 'Logros')}
        </Texto>
        <Texto color={c.tinta2}>
          {n === 1 ? t('logros.una', '1 medalla ganada') : t('logros.n', '{n} medallas ganadas', { n })}
        </Texto>
      </View>
      <Icono nombre="chevron" color={c.tinta2} tam={20} />
    </Pressable>
  )
}

/** Traer los logros recorre todo el historial: en Hoy basta con la copia de las últimas horas. */
const VALE_MS = 6 * 3_600_000

/** En Hoy: solo la medalla que está más cerca, con cuánto falta. */
export const ProximaMedalla: React.FC<{ alTocar: () => void }> = ({ alTocar }) => {
  const t = useT()
  const c = useColores()
  const { dato } = useDatos('logros', traerLogros, VALE_MS)
  const l = dato && proxima(dato)
  if (!l || l.siguiente === null) return null
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('logros.proxima_de', 'Próxima medalla: {x}', { x: l.familia.titulo })}
      onPress={alTocar}
      style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
    >
      <Panel style={{ flexDirection: 'row', alignItems: 'center', padding: 16 }}>
        <MedallaDe l={{ ...l, logrado: null }} tam={72} />
        <View style={{ flex: 1, gap: 6 }}>
          <Texto tam="nota" color={c.tinta2}>
            {t('logros.proxima', 'Próxima medalla')}
          </Texto>
          <Texto peso="fuerte">{l.familia.titulo}</Texto>
          <Barra parte={l.parte} descripcion={l.familia.titulo} />
          <Texto tam="mini" color={c.tinta2}>
            {t('logros.llevas', '{v} de {m}', { v: corto(l.valor), m: corto(l.siguiente) })}
          </Texto>
        </View>
      </Panel>
    </Pressable>
  )
}

/** Al terminar un entreno que ya subió: las medallas que antes no estaban. Sin copia de antes no se celebra nada. */
export const useMedallasNuevas = (listo: boolean): Logro[] => {
  const { api, activa } = useCuenta()
  const [nuevas, setNuevas] = useState<Logro[]>([])
  const id = activa?.userId
  useEffect(() => {
    if (!listo || !api || id === undefined) return
    let vivo = true
    const mirar = async () => {
      const clave = `mwas.cache.${id}.logros`
      const antes = await leer<{ dato: Datos }>(clave)
      const dato = await traerLogros(api)
      await escribir(clave, { dato, cuando: new Date().toISOString() })
      if (vivo && antes?.dato) setNuevas(medallasNuevas(antes.dato, dato))
    }
    void mirar().catch(() => undefined)
    return () => {
      vivo = false
    }
  }, [listo, api, id])
  return nuevas
}

export const PantallaLogros: React.FC<{ volver: { texto: string; ir: () => void } }> = ({ volver }) => {
  const t = useT()
  const c = useColores()
  const { dato, cargando, error, recargar } = useDatos('logros', traerLogros)
  if (!dato) {
    return (
      <Pagina titulo={t('logros.titulo', 'Logros')} alVolver={volver}>
        {cargando && <Cargando />}
        <Aviso
          tipo="error"
          texto={error}
          accion={{ texto: t('comun.reintentar', 'Reintentar'), alTocar: () => void recargar() }}
        />
      </Pagina>
    )
  }
  const l = logrosDe(dato)
  if (medallasDe(l) === 0 && l.every((x) => x.parte === 0)) {
    return (
      <Pagina titulo={t('logros.titulo', 'Logros')} alVolver={volver}>
        <Panel>
          <Vacio
            pose="celebra"
            titulo={t('logros.vacio', 'Tu primera medalla está cerca')}
            texto={t('logros.vacio_texto', 'Con tu primer entreno empieza a llenarse. Solo cuenta lo medido.')}
          />
        </Panel>
      </Pagina>
    )
  }
  return (
    <Pagina titulo={t('logros.titulo', 'Logros')} alVolver={volver}>
      <Panel destacado>
        <Texto tam="cifraM" peso="cifra">
          {String(medallasDe(l))}
        </Texto>
        <Texto color={c.tinta2}>
          {medallasDe(l) === 1
            ? t('logros.total1', 'medalla ganada. Cada escalón suma una.')
            : t('logros.total', 'medallas ganadas. Cada escalón suma una.')}
        </Texto>
      </Panel>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {l.map((x) => (
          <View
            key={x.familia.id}
            style={{
              flexBasis: '46%',
              flexGrow: 1,
              backgroundColor: c.superficie,
              borderRadius: RADIO.panel,
              padding: 14,
              alignItems: 'center',
              gap: 6,
            }}
          >
            <MedallaDe l={x} tam={104} />
            <Texto peso="fuerte" style={{ textAlign: 'center' }}>
              {x.familia.titulo}
            </Texto>
            <Texto tam="mini" color={c.tinta2} style={{ textAlign: 'center' }}>
              {x.siguiente === null
                ? t('logros.todas', '¡Todas! {v}', { v: corto(x.valor) })
                : t('logros.vas', '{v} de {m} para la próxima', { v: corto(x.valor), m: corto(x.siguiente) })}
            </Texto>
            <View style={{ alignSelf: 'stretch' }}>
              <Barra parte={x.parte} descripcion={x.familia.titulo} />
            </View>
          </View>
        ))}
      </View>
    </Pagina>
  )
}
