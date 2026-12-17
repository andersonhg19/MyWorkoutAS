import React, { useEffect, useState } from 'react'

import { Pressable, View } from 'react-native'

import { Acordeon } from '@componentes/Acordeon'
import { Anillo } from '@componentes/Anillo'
import { Boton } from '@componentes/Boton'
import { Chips } from '@componentes/Chips'
import { Degradado } from '@componentes/Degradado'
import { Aviso, Pagina, Panel } from '@componentes/Panel'
import { Tarjeta } from '@componentes/Tarjeta'
import { Texto } from '@componentes/Texto'
import { conConsejos } from '@config'
import { useCuenta } from '@contextos/Cuenta'
import { useT } from '@contextos/Idioma'
import { useDatos } from '@hooks/useDatos'
import { escribir, leer } from '@logica/almacen'
import {
  AVISO_SALUD,
  PROTOCOLOS,
  aHorasMin,
  consejoEntreno,
  cumplido,
  faseDe,
  horasEntre,
  protocoloDe,
  semanaDeAyunos,
} from '@logica/ayuno'
import type { Ayuno as AyunoServidor, Protocolo } from '@servicios/casa'
import { RADIO, useColores } from '@tema'

import type { Comun } from './comun'

const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
const COLORES: [string, string] = ['#7C5CFF', '#2EC7E6']

/** Re-dibuja cada 30 s mientras haya un ayuno abierto. */
const useAhora = (activo: boolean) => {
  const [ahora, setAhora] = useState(Date.now())
  useEffect(() => {
    if (!activo) return
    const t = setInterval(() => setAhora(Date.now()), 30_000)
    return () => clearInterval(t)
  }, [activo])
  return ahora
}

const hora = (ms: number) => new Date(ms).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' })

/** Entrada en Cuerpo: muestra el ayuno abierto o invita a empezar. */
export const TarjetaAyuno: React.FC<{ ir: (r: string) => void; activo?: AyunoServidor | null; alto?: number }> = ({
  ir,
  activo,
  alto,
}) => {
  const t = useT()
  const horas = activo ? horasEntre(activo.inicio) : 0
  return (
    <Tarjeta
      tipo="meta"
      pose={activo ? 'descansa' : undefined}
      marca={activo ? t('ayuno.en_curso', 'En curso') : t('ayuno.marca', 'Ayuno')}
      titulo={activo ? aHorasMin(horas) : t('ayuno.titulo', 'Ayuno intermitente')}
      sub={
        activo
          ? t('ayuno.de_meta', 'de {h} h · {fase}', { h: activo.metaHoras, fase: faseDe(horas).nombre })
          : t('ayuno.sub', 'Lleva tus horas sin comer con un anillo y tu semana.')
      }
      etiqueta={t('ayuno.titulo', 'Ayuno intermitente')}
      alto={alto}
      alTocar={() => ir('cuerpo/ayuno')}
    />
  )
}

/** En Hoy. El ayuno se marca en cada comida: empezar y terminar van a un solo toque, con el último protocolo usado. */
export const AyunoRapido: React.FC<{ ir: (r: string) => void }> = ({ ir }) => {
  const t = useT()
  const c = useColores()
  const { api } = useCuenta()
  const { dato, recargar } = useDatos('ayunos', (a) => a.ayunos())
  const activo = dato?.activo ?? null
  const ahora = useAhora(!!activo)
  const [ocupado, setOcupado] = useState(false)
  const [falla, setFalla] = useState<string | null>(null)
  if (!api || !dato) return null
  const ultimo = dato.historial[0]
  const protocolo: Protocolo = ultimo?.protocolo ?? '14:10'
  const meta = ultimo?.metaHoras ?? protocoloDe(protocolo)?.horas ?? 14
  const horas = activo ? horasEntre(activo.inicio, Math.max(ahora, Date.now())) : 0
  const hacer = (f: Promise<unknown>) => {
    setFalla(null)
    setOcupado(true)
    void f
      .then(() => recargar())
      .catch((e: unknown) => setFalla(e instanceof Error ? e.message : 'Algo falló'))
      .finally(() => setOcupado(false))
  }
  const detalle = activo
    ? t('ayuno.meta_fase', 'Meta {h} h · {fase}', { h: activo.metaHoras, fase: faseDe(horas).nombre })
    : ultimo
      ? t('ayuno.ultimo', 'El último: {t}', { t: aHorasMin(horasEntre(ultimo.inicio, ultimo.fin ?? ultimo.inicio)) })
      : t('ayuno.como', 'Al terminar de comer, tócalo y empieza a contar.')
  return (
    <Panel>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('ayuno.titulo', 'Ayuno intermitente')}
        onPress={() => ir('cuerpo/ayuno')}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, opacity: pressed ? 0.75 : 1 })}
      >
        <Anillo
          parte={activo ? horas / activo.metaHoras : 0}
          tam={64}
          grosor={7}
          colores={COLORES}
          descripcion={t('ayuno.anillo', '{h} de {m} horas', { h: Math.floor(horas), m: activo?.metaHoras ?? meta })}
        >
          <Texto tam={15} peso="cifra">
            {activo ? `${Math.floor(horas)} h` : '0 h'}
          </Texto>
        </Anillo>
        <View style={{ flex: 1, gap: 2 }}>
          <Texto peso="fuerte">
            {activo
              ? t('ayuno.ayunando', 'Ayunando: {t}', { t: aHorasMin(horas) })
              : t('ayuno.titulo', 'Ayuno intermitente')}
          </Texto>
          <Texto tam={14} color={c.tinta2}>
            {detalle}
          </Texto>
        </View>
        <Texto tam={22} color={c.tinta2}>
          ›
        </Texto>
      </Pressable>
      <Aviso texto={falla} />
      <Boton
        texto={
          activo
            ? t('ayuno.ya_comi', 'Ya comí: terminar ayuno')
            : t('ayuno.acabo', 'Acabo de comer: empezar {h} h', { h: meta })
        }
        inactivo={ocupado}
        alTocar={() => hacer(activo ? api.terminarAyuno() : api.empezarAyuno(protocolo, meta))}
      />
    </Panel>
  )
}

const Semana: React.FC<{ historial: AyunoServidor[]; meta: number }> = ({ historial, meta }) => {
  const c = useColores()
  const t = useT()
  const { horas, cumplidos } = semanaDeAyunos(historial)
  const techo = Math.max(meta, ...horas, 1)
  const ALTO = 96
  return (
    <Panel titulo={t('ayuno.semana', 'Tu semana')}>
      <Texto tam={15} color={c.tinta2}>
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
            <Texto tam={12} color={c.tinta2}>
              {DIAS[n]}
            </Texto>
          </View>
        ))}
      </View>
    </Panel>
  )
}

export const PantallaAyuno: React.FC<Comun> = ({ ir }) => {
  const t = useT()
  const c = useColores()
  const { api, activa } = useCuenta()
  const { dato, error, recargar } = useDatos('ayunos', (a) => a.ayunos())
  const [protocolo, setProtocolo] = useState<Protocolo>('14:10')
  const [atras, setAtras] = useState(0)
  const [avanzados, setAvanzados] = useState(false)
  const [falla, setFalla] = useState<string | null>(null)
  const [seguro, setSeguro] = useState(false)
  const [aviso, setAviso] = useState<boolean | null>(null)
  const claveAviso = `mwas.ayuno.aviso.${activa?.userId ?? 'sin'}`
  useEffect(() => {
    void leer<boolean>(claveAviso).then((x) => setAviso(!!x))
  }, [claveAviso])
  const activo = dato?.activo ?? null
  const ahora = useAhora(!!activo)
  const hacer = (f?: Promise<unknown>) => {
    setFalla(null)
    void f?.then(() => recargar()).catch((e: unknown) => setFalla(e instanceof Error ? e.message : 'Algo falló'))
  }
  const volver = { texto: t('menu.cuerpo', 'Cuerpo'), ir: () => ir('cuerpo') }
  if (!api) {
    return (
      <Pagina titulo={t('ayuno.titulo', 'Ayuno intermitente')} alVolver={volver}>
        <Texto>{t('ayuno.cuenta', 'Entra a tu cuenta para llevar tus ayunos.')}</Texto>
      </Pagina>
    )
  }
  if (conConsejos() && aviso === false) {
    return (
      <Pagina titulo={t('ayuno.titulo', 'Ayuno intermitente')} alVolver={volver}>
        <Panel titulo={t('ayuno.antes', 'Antes de empezar')}>
          <Texto>{t('ayuno.aviso', AVISO_SALUD)}</Texto>
          <Texto color={c.tinta2}>
            {t(
              'ayuno.evidencia',
              'Los estudios muestran que el ayuno baja de peso más o menos lo mismo que comer un poco menos cada día. Úsalo si te ayuda a organizarte, con proteína en cada comida y fuerza 2 o 3 días por semana.',
            )}
          </Texto>
          <Boton
            texto={t('ayuno.entiendo', 'Entiendo, continuar')}
            clase="principal"
            alTocar={() => {
              void escribir(claveAviso, true)
              setAviso(true)
            }}
          />
        </Panel>
      </Pagina>
    )
  }
  const horas = activo ? horasEntre(activo.inicio, Math.max(ahora, Date.now())) : 0
  const consejo = conConsejos() && activo ? consejoEntreno(horas) : null
  const visibles = PROTOCOLOS.filter((p) => avanzados || !p.avanzado)
  const info = protocoloDe(protocolo)
  const correr = (minutos: number) => {
    if (!activo) return
    hacer(api.inicioAyuno(new Date(Date.parse(activo.inicio) + minutos * 60_000).toISOString()))
  }
  return (
    <Pagina titulo={t('ayuno.titulo', 'Ayuno intermitente')} alVolver={volver}>
      <Aviso texto={falla ?? error} />
      {activo ? (
        <Panel destacado>
          <View style={{ alignItems: 'center', gap: 8 }}>
            <Anillo
              parte={horas / activo.metaHoras}
              tam={240}
              grosor={18}
              colores={COLORES}
              descripcion={t('ayuno.anillo', '{h} de {m} horas', { h: Math.floor(horas), m: activo.metaHoras })}
            >
              <Texto tam={14} color={c.tinta2}>
                {t('ayuno.llevas', 'Llevas')}
              </Texto>
              <Texto tam={40} peso="cifra">
                {aHorasMin(horas)}
              </Texto>
              <Texto tam={14} color={c.tinta2}>
                {`${Math.min(100, Math.floor((horas / activo.metaHoras) * 100))} %`}
              </Texto>
            </Anillo>
            <Texto tam={18} peso="fuerte" role="status">
              {horas >= activo.metaHoras
                ? t('ayuno.logrado', '¡Meta de {h} h cumplida!', { h: activo.metaHoras })
                : t('ayuno.hasta', 'Meta {h} h: a las {hora}', {
                    h: activo.metaHoras,
                    hora: hora(Date.parse(activo.inicio) + activo.metaHoras * 3_600_000),
                  })}
            </Texto>
          </View>
          <View style={{ backgroundColor: c.hundido, borderRadius: RADIO.control, padding: 12, gap: 2 }}>
            <Texto peso="fuerte">{faseDe(horas).nombre}</Texto>
            <Texto tam={15} color={c.tinta2}>
              {faseDe(horas).que}
            </Texto>
            {conConsejos() && (
              <Texto tam={12} color={c.tinta2}>
                {t('ayuno.orientativo', 'Orientativo: cada cuerpo va a su ritmo.')}
              </Texto>
            )}
          </View>
          {consejo && <Aviso texto={consejo} />}
          <Boton
            texto={t('ayuno.terminar', 'Terminar ayuno')}
            clase="principal"
            alto={60}
            alTocar={() => hacer(api.terminarAyuno())}
          />
          <Acordeon
            plano
            titulo={t('ayuno.corregir', 'Corregir')}
            resumen={t('ayuno.empezo', 'Empezó: {hora} · ¿Fue a otra hora?', { hora: hora(Date.parse(activo.inicio)) })}
          >
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Boton texto={t('ayuno.antes15', '15 min antes')} alTocar={() => correr(-15)} style={{ flex: 1 }} />
              <Boton texto={t('ayuno.despues15', '15 min después')} alTocar={() => correr(15)} style={{ flex: 1 }} />
            </View>
            {seguro ? (
              <>
                <Texto color={c.aviso}>{t('ayuno.seguro', 'Se borra y no cuenta. ¿Seguro?')}</Texto>
                <Boton
                  texto={t('ayuno.si_descartar', 'Sí, descartar')}
                  alTocar={() => {
                    setSeguro(false)
                    hacer(api.descartarAyuno())
                  }}
                />
                <Boton texto={t('comun.cancelar', 'Cancelar')} clase="plano" alTocar={() => setSeguro(false)} />
              </>
            ) : (
              <Boton
                texto={t('ayuno.descartar', 'Lo empecé por error')}
                clase="plano"
                alTocar={() => setSeguro(true)}
              />
            )}
          </Acordeon>
        </Panel>
      ) : (
        dato && (
          <Panel titulo={t('ayuno.nuevo', 'Empieza un ayuno')} destacado>
            <Chips
              rotulo={t('ayuno.protocolo', 'Protocolo')}
              valor={protocolo}
              opciones={visibles.map((p) => [p.id, p.nombre] as const)}
              alElegir={setProtocolo}
            />
            {info && <Texto color={c.tinta2}>{info.para}</Texto>}
            {!avanzados && (
              <Boton
                texto={t('ayuno.ver_avanzados', 'Ver protocolos avanzados')}
                clase="plano"
                alTocar={() => setAvanzados(true)}
              />
            )}
            {conConsejos() && info?.avanzado && (
              <Aviso
                texto={t('ayuno.avanzado', 'Es un protocolo avanzado: empieza por 14:10 o 16:8 si nunca has ayunado.')}
              />
            )}
            <Chips
              rotulo={t('ayuno.desde', 'Mi última comida fue')}
              valor={atras}
              opciones={[
                [0, t('ayuno.ahora', 'Ahora')],
                [1, t('ayuno.hace', 'Hace {h} h', { h: 1 })],
                [2, t('ayuno.hace', 'Hace {h} h', { h: 2 })],
                [3, t('ayuno.hace', 'Hace {h} h', { h: 3 })],
              ]}
              alElegir={setAtras}
            />
            <Boton
              texto={t('ayuno.empezar', 'Empezar ayuno de {h} h', { h: info?.horas ?? 14 })}
              clase="principal"
              alto={60}
              alTocar={() =>
                hacer(
                  api.empezarAyuno(
                    protocolo,
                    info?.horas ?? 14,
                    atras ? new Date(Date.now() - atras * 3_600_000).toISOString() : undefined,
                  ),
                )
              }
            />
          </Panel>
        )
      )}
      {dato && <Semana historial={dato.historial} meta={activo?.metaHoras ?? info?.horas ?? 14} />}
      {dato && dato.historial.length > 0 && (
        <Panel titulo={t('ayuno.ultimos', 'Últimos ayunos')}>
          {dato.historial.slice(0, 7).map((a) => (
            <View key={a.id} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <Texto>
                {new Date(a.inicio).toLocaleDateString('es-CO', { weekday: 'short', day: 'numeric', month: 'short' })}
              </Texto>
              <Texto color={cumplido(a) ? c.recuperar : c.tinta2}>
                {`${aHorasMin(horasEntre(a.inicio, a.fin ?? a.inicio))} / ${a.metaHoras} h${cumplido(a) ? ' ✓' : ''}`}
              </Texto>
            </View>
          ))}
        </Panel>
      )}
      {conConsejos() && (
        <Texto tam={13} color={c.tinta2}>
          {t(
            'ayuno.tip',
            'Agua, café o té sin azúcar están bien. Al comer, prioriza proteína y verduras. La fuerza 2 o 3 veces por semana ayuda a no perder músculo.',
          )}
        </Texto>
      )}
    </Pagina>
  )
}
