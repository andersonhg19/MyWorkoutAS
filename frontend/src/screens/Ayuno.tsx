import React, { useEffect, useState } from 'react'

import { Pressable, View } from 'react-native'

import { Acordeon } from '@componentes/Acordeon'
import { Anillo } from '@componentes/Anillo'
import { Boton } from '@componentes/Boton'
import { Cargando } from '@componentes/Cargando'
import { Chips } from '@componentes/Chips'
import { Confirmar } from '@componentes/Confirmar'
import { Degradado } from '@componentes/Degradado'
import { FilaEditable } from '@componentes/FilaEditable'
import { Icono, NombreIcono } from '@componentes/Icono'
import { Mascota } from '@componentes/Mascota'
import { Aviso, Pagina, Panel } from '@componentes/Panel'
import { Pestanas } from '@componentes/Pestanas'
import { Tarjeta } from '@componentes/Tarjeta'
import { Texto } from '@componentes/Texto'
import { Vacio } from '@componentes/Vacio'
import { conConsejos } from '@config'
import { useCuenta } from '@contextos/Cuenta'
import { useDeshacer } from '@contextos/Deshacer'
import { T, useT } from '@contextos/Idioma'
import { useAccion } from '@hooks/useAccion'
import { useDatos } from '@hooks/useDatos'
import { escribir, leer } from '@logica/almacen'
import {
  AVISO_SALUD,
  EstadoAyuno,
  PROTOCOLOS,
  PROTOCOLO_INICIAL,
  aHorasMin,
  aReloj,
  calorica,
  comidasDelDia,
  consejoEntreno,
  cumplido,
  estadoAyuno,
  faseDe,
  horasEntre,
  minutosDeComida,
  protocoloDe,
  semanaDeAyunos,
  sugerirOlvidado,
  ventanaPromedio,
} from '@logica/ayuno'
import { aDiaCorto, aHoraCorta } from '@logica/formato'
import { useRecordado } from '@logica/recordar'
import type {
  Api,
  Ayuno as AyunoServidor,
  Comida,
  HorarioAyuno,
  MisAyunos,
  Protocolo,
  TipoComida,
} from '@servicios/casa'
import { PALETAS, RADIO, useColores } from '@tema'
import { vibrar } from '@utils/dispositivo'

import { MesDeAyunos, PesoConAyuno } from './ayuno/MesDeAyunos'
import type { Comun } from './comun'

const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
const COLORES = PALETAS.ayuno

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

const hora = aHoraCorta
const dia = aDiaCorto

type Hacer = (f: () => Promise<unknown> | undefined, hecho?: string) => void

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
      tipo="comida"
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
  const { hacer, ocupado, falla } = useAccion()
  if (!api || !dato) return null
  const ultimo = dato.historial[0]
  const protocolo: Protocolo = ultimo?.protocolo ?? PROTOCOLO_INICIAL
  const meta = ultimo?.metaHoras ?? protocoloDe(protocolo)?.horas ?? 14
  const horas = activo ? horasEntre(activo.inicio, Math.max(ahora, Date.now())) : 0
  const estado = estadoAyuno(
    { activo, historial: dato.historial, horario: dato.horario, comidas: dato.comidas },
    Math.max(ahora, Date.now()),
  )
  const comiendo = estado.tipo === 'comiendo' ? estado : null
  const detalle = comiendo
    ? t('ayuno.comiendo_hace', 'Comiendo desde las {h} ({m} min)', {
        h: hora(comiendo.desde),
        m: Math.round(comiendo.minutos),
      })
    : activo
      ? t('ayuno.meta_fase', 'Meta {h} h · {fase}', { h: activo.metaHoras, fase: faseDe(horas).nombre })
      : estado.tipo === 'ventana'
        ? t('ayuno.ventana_hoy', 'Ventana abierta: cierra a las {h}', { h: hora(estado.cierra) })
        : ultimo
          ? t('ayuno.ultimo', 'El último: {t}', {
              t: aHorasMin(horasEntre(ultimo.inicio, ultimo.fin ?? ultimo.inicio)),
            })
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
          <Texto tam="nota" peso="cifra">
            {activo ? `${Math.floor(horas)} h` : '0 h'}
          </Texto>
        </Anillo>
        <View style={{ flex: 1, gap: 2 }}>
          <Texto peso="fuerte">
            {comiendo
              ? t('ayuno.comiendo_titulo', 'Comiendo')
              : activo
                ? t('ayuno.ayunando', 'Ayunando: {t}', { t: aHorasMin(horas) })
                : t('ayuno.titulo', 'Ayuno intermitente')}
          </Texto>
          <Texto tam="nota" color={c.tinta2}>
            {detalle}
          </Texto>
        </View>
        <Icono nombre="chevron" color={c.tinta2} tam={20} />
      </Pressable>
      <Aviso texto={falla} />
      <Boton
        texto={comiendo ? t('ayuno.termine', 'Terminé de comer') : t('ayuno.voy_a_comer', 'Voy a comer')}
        clase={comiendo ? 'principal' : undefined}
        inactivo={ocupado}
        icono="comida"
        alTocar={() => void hacer(() => (comiendo ? api.termineDeComer() : api.voyAComer()), recargar)}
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
    </Panel>
  )
}

const VENTANA = PALETAS.ventana
const MIN = 60_000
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

/** −/+ de 15 o 30 minutos sobre una hora: sin teclados ni selectores que fallan en Bluefy. */
const AjusteHora: React.FC<{
  rotulo: string
  ms: number
  paso?: number
  max?: number
  alCambiar: (ms: number) => void
}> = ({ rotulo, ms, paso = 15, max, alCambiar }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
    <Texto style={{ flex: 1 }}>{rotulo}</Texto>
    <Boton
      texto="−"
      etiqueta={`${rotulo}: ${paso} min antes`}
      alto={48}
      style={{ width: 48, paddingHorizontal: 0 }}
      alTocar={() => alCambiar(ms - paso * MIN)}
    />
    <Texto peso="fuerte" style={{ width: 128, textAlign: 'center' }}>
      {`${dia(ms)} ${hora(ms)}`}
    </Texto>
    <Boton
      texto="+"
      etiqueta={`${rotulo}: ${paso} min después`}
      alto={48}
      inactivo={max !== undefined && ms + paso * MIN > max}
      style={{ width: 48, paddingHorizontal: 0 }}
      alTocar={() => alCambiar(ms + paso * MIN)}
    />
  </View>
)

/** Hace cuántos minutos: 0 = ahora. */
const haceMin = (m: number) => (m ? new Date(Date.now() - m * MIN).toISOString() : undefined)
const minutosTexto = (m: number) => (m < 60 ? `${Math.max(0, Math.round(m))} min` : aHorasMin(m / 60))

const Cuando: React.FC<{ rotulo: string; valor: number; opciones: number[]; alElegir: (m: number) => void }> = ({
  rotulo,
  valor,
  opciones,
  alElegir,
}) => {
  const t = useT()
  return (
    <Chips
      rotulo={rotulo}
      valor={valor}
      opciones={opciones.map(
        (m) =>
          [
            m,
            m === 0
              ? t('ayuno.ahora', 'Ahora')
              : m === -1
                ? t('ayuno.no_se', 'No sé')
                : t('ayuno.hace_min', 'Hace {m} min', { m }),
          ] as const,
      )}
      alElegir={alElegir}
    />
  )
}

/**
 * «Voy a comer» y «Terminé de comer»: independientes. Voy a comer termina el ayuno; Terminé empieza uno nuevo
 * desde ahí. Si nunca se marca Terminé, la comida se cierra sola a las 2 h. Ver documentación/ayuno-comidas.md.
 */
const Comer: React.FC<{
  estado: EstadoAyuno
  hacer: Hacer
  api: Api
  ocupado: boolean
}> = ({ estado, hacer, api, ocupado }) => {
  const t = useT()
  const c = useColores()
  const [cuando, setCuando] = useState(0)
  const [empece, setEmpece] = useState(-1)
  const [tipo, setTipo] = useState<TipoComida>('comida')
  const ayunando = estado.tipo === 'ayunando'
  if (estado.tipo === 'comiendo') {
    const posibles = [0, 15, 30].filter((m) => Date.now() - m * MIN >= estado.desde)
    return (
      <Panel destacado>
        <View style={{ alignItems: 'center', gap: 8 }}>
          <Anillo
            parte={Math.min(1, estado.minutos / 60)}
            tam={200}
            grosor={16}
            colores={VENTANA}
            descripcion={t('ayuno.comiendo_desc', 'Comiendo desde hace {m}', { m: minutosTexto(estado.minutos) })}
          >
            <Icono nombre="comida" color={c.tinta} tam={28} />
            <Texto tam="cifraM" peso="cifra">
              {minutosTexto(estado.minutos)}
            </Texto>
            <Texto tam="nota" color={c.tinta2}>
              {t('ayuno.comiendo', 'comiendo')}
            </Texto>
          </Anillo>
          <Texto tam="destacado" peso="fuerte" role="status">
            {t('ayuno.empezaste', 'Empezaste a comer a las {h}', { h: hora(estado.desde) })}
          </Texto>
        </View>
        <Mascota
          pose="come"
          tam={72}
          dice={
            estado.minutos > 90
              ? t('ayuno.chada_larga', 'Va larga la comida. Si ya acabaste, márcalo y empezamos a contar.')
              : t('ayuno.chada_come', '¡Buen provecho! Proteína y verduras primero.')
          }
        />
        <Chips
          rotulo={t('ayuno.que_fue', '¿Qué fue?')}
          valor={tipo}
          opciones={(['comida', 'snack', 'bebida'] as const).map((x) => [x, nombresDeComida(t)[x]] as const)}
          alElegir={setTipo}
        />
        {posibles.length > 1 && (
          <Cuando
            rotulo={t('ayuno.terminaste', 'Terminaste')}
            valor={cuando}
            opciones={posibles}
            alElegir={setCuando}
          />
        )}
        <Boton
          texto={t('ayuno.termine', 'Terminé de comer')}
          clase="principal"
          alto={60}
          inactivo={ocupado}
          alTocar={() =>
            hacer(
              () => api.termineDeComer(haceMin(cuando), undefined, tipo),
              t('ayuno.hecho_termine', 'Terminaste de comer: tu ayuno ya cuenta.'),
            )
          }
        />
        <Texto tam="nota" color={c.tinta2}>
          {t(
            'ayuno.cierra_sola',
            'Si no lo marcas, a las {a} la cierro sola como terminada a las {b}, y el ayuno cuenta desde ahí.',
            { a: hora(estado.cierraSola), b: hora(estado.finSupuesto) },
          )}
        </Texto>
        <Boton
          texto={t('ayuno.me_equivoque', 'Me equivoqué, no comí')}
          clase="plano"
          inactivo={ocupado}
          alTocar={() => hacer(() => api.deshacerComida(), t('ayuno.hecho_deshacer', 'Listo: todo quedó como antes.'))}
        />
      </Panel>
    )
  }
  return (
    <Panel titulo={ayunando ? undefined : t('ayuno.vas_a_comer', '¿Vas a comer?')}>
      <Cuando rotulo={t('ayuno.cuando', 'Cuándo')} valor={cuando} opciones={[0, 15, 30, 60]} alElegir={setCuando} />
      <Boton
        texto={t('ayuno.voy_a_comer', 'Voy a comer')}
        clase={ayunando ? undefined : 'principal'}
        alto={60}
        inactivo={ocupado}
        alTocar={() =>
          hacer(
            () => api.voyAComer(haceMin(cuando)),
            t('ayuno.hecho_voy', 'A comer. Cuando acabes, toca «Terminé de comer».'),
          )
        }
      />
      {ayunando && (
        <Texto tam="nota" color={c.tinta2}>
          {t('ayuno.voy_termina', 'Al tocar «Voy a comer» termina tu ayuno.')}
        </Texto>
      )}
      <Acordeon plano titulo={t('ayuno.ya_comi_sin', 'Ya comí y no lo marqué')}>
        <Cuando
          rotulo={t('ayuno.empece', 'Empecé a comer')}
          valor={empece}
          opciones={[-1, 15, 30, 60]}
          alElegir={setEmpece}
        />
        <Boton
          texto={t('ayuno.termine', 'Terminé de comer')}
          inactivo={ocupado}
          alTocar={() =>
            hacer(
              () => api.termineDeComer(undefined, empece > 0 ? haceMin(empece) : undefined),
              t('ayuno.hecho_termine', 'Terminaste de comer: tu ayuno ya cuenta.'),
            )
          }
        />
      </Acordeon>
      <Boton
        texto={t('ayuno.sin_calorias', 'Tomé algo sin calorías')}
        clase="plano"
        inactivo={ocupado}
        alTocar={() =>
          hacer(
            () => api.anotarComida('sin_calorias'),
            t('ayuno.hecho_sin', 'Anotado. Agua, café o té solos no rompen el ayuno.'),
          )
        }
      />
    </Panel>
  )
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
      <AjusteHora
        rotulo={t('ayuno.empezo_comer', 'Empezó')}
        ms={tramo.inicio}
        alCambiar={(v) => setTramo({ ...tramo, inicio: v })}
      />
      {calorica(x) && (
        <AjusteHora
          rotulo={t('ayuno.termino_comer', 'Terminó')}
          ms={tramo.fin}
          max={Date.now()}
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

const ComidasDeHoy: React.FC<{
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
    <Panel titulo={t('ayuno.hoy_comiste', 'Hoy')}>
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
    </Panel>
  )
}

/** Una comida que no se marcó a tiempo, con su inicio y su fin: corta el ayuno si cae dentro del que va en marcha. */
const ComidaPasada: React.FC<{ hacer: Hacer; api: Api }> = ({ hacer, api }) => {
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
      <AjusteHora
        rotulo={t('ayuno.empezo_comer', 'Empezó')}
        ms={actual.inicio}
        alCambiar={(x) => setTramo({ ...actual, inicio: x })}
      />
      <AjusteHora
        rotulo={t('ayuno.termino_comer', 'Terminó')}
        ms={actual.fin}
        max={Date.now()}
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

/** El reloj de la ventana de comida: también cuenta, como el del ayuno, pero hacia el cierre. */
const RelojVentana: React.FC<{ estado: Extract<EstadoAyuno, { tipo: 'ventana' | 'cerrada' }>; ahora: number }> = ({
  estado,
  ahora,
}) => {
  const t = useT()
  const c = useColores()
  if (estado.tipo === 'cerrada') {
    return (
      <Panel destacado>
        <Texto tam="destacado" peso="fuerte" role="status">
          {t('ayuno.cerro', 'Tu ventana cerró a las {h}', { h: hora(estado.cerro) })}
        </Texto>
        <Texto color={c.tinta2}>
          {t('ayuno.cerro_que', 'Si ya terminaste de comer, empieza tu ayuno desde tu última comida.')}
        </Texto>
      </Panel>
    )
  }
  const total = estado.cierra - estado.desde
  const falta = Math.max(0, estado.cierra - ahora)
  return (
    <Panel destacado>
      <View style={{ alignItems: 'center', gap: 8 }}>
        <Anillo
          parte={(ahora - estado.desde) / total}
          tam={220}
          grosor={16}
          colores={VENTANA}
          descripcion={t('ayuno.anillo_ventana', 'Ventana de comida: faltan {t} para cerrar', {
            t: aHorasMin(falta / 3_600_000),
          })}
        >
          <Texto tam="nota" color={c.tinta2}>
            {t('ayuno.ventana_abierta', 'Ventana abierta')}
          </Texto>
          <Texto tam="cifraM" peso="cifra">
            {aHorasMin(falta / 3_600_000)}
          </Texto>
          <Texto tam="nota" color={c.tinta2}>
            {t('ayuno.para_cerrar', 'para cerrar')}
          </Texto>
        </Anillo>
        <Texto tam="destacado" peso="fuerte" role="status">
          {t('ayuno.cierra_a', 'Cierra a las {h}', { h: hora(estado.cierra) })}
        </Texto>
      </View>
    </Panel>
  )
}

const FilaAyuno: React.FC<{ a: AyunoServidor; hacer: Hacer; api: Api; alBorrar: () => void }> = ({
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
          <AjusteHora rotulo={t('ayuno.inicio', 'Inicio')} ms={inicio} alCambiar={setInicio} />
          <AjusteHora rotulo={t('ayuno.fin', 'Fin')} ms={fin} max={Date.now()} alCambiar={setFin} />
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

const Olvidado: React.FC<{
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
      <AjusteHora
        rotulo={t('ayuno.inicio', 'Inicio')}
        ms={actual.inicio}
        alCambiar={(x) => setTramo({ ...actual, inicio: x })}
      />
      <AjusteHora
        rotulo={t('ayuno.fin', 'Fin')}
        ms={actual.fin}
        max={Date.now()}
        alCambiar={(x) => setTramo({ ...actual, fin: x })}
      />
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

const Horario: React.FC<{
  horario?: HorarioAyuno | null
  hacer: Hacer
  api: Api
}> = ({ horario, hacer, api }) => {
  const t = useT()
  const c = useColores()
  const [protocolo, setProtocolo] = useState<HorarioAyuno['protocolo']>(horario?.protocolo ?? PROTOCOLO_INICIAL)
  const [inicio, setInicio] = useState(horario?.inicioLocal ?? '20:00')
  const mover = (min: number) => {
    const [h, m] = inicio.split(':').map(Number)
    const total = (h * 60 + m + min + 1440) % 1440
    setInicio(`${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`)
  }
  const info = protocoloDe(protocolo)
  const abre = (() => {
    const [h, m] = inicio.split(':').map(Number)
    const total = (h * 60 + m + (info?.horas ?? 14) * 60) % 1440
    return aReloj(total)
  })()
  return (
    <Acordeon
      plano
      titulo={t('ayuno.horario', 'Mi horario')}
      resumen={
        horario
          ? t('ayuno.horario_si', '{p} · ayuno desde las {h}', { p: horario.protocolo, h: horario.inicioLocal })
          : t('ayuno.horario_no', 'Sin horario: la ventana dura 24 h menos tu meta.')
      }
    >
      <Chips
        rotulo={t('ayuno.protocolo_hab', 'Protocolo habitual')}
        valor={protocolo}
        opciones={PROTOCOLOS.filter((p) => p.id !== 'libre').map(
          (p) => [p.id as HorarioAyuno['protocolo'], p.nombre] as const,
        )}
        alElegir={setProtocolo}
      />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Texto style={{ flex: 1 }}>{t('ayuno.empiezo', 'Termino de cenar y empiezo a las')}</Texto>
        <Boton
          texto="−"
          etiqueta={t('ayuno.antes30', '30 min antes')}
          alto={48}
          style={{ width: 48, paddingHorizontal: 0 }}
          alTocar={() => mover(-30)}
        />
        <Texto peso="fuerte" style={{ width: 64, textAlign: 'center' }}>
          {inicio}
        </Texto>
        <Boton
          texto="+"
          etiqueta={t('ayuno.despues30', '30 min después')}
          alto={48}
          style={{ width: 48, paddingHorizontal: 0 }}
          alTocar={() => mover(30)}
        />
      </View>
      <Texto tam="nota" color={c.tinta2}>
        {t('ayuno.ventana_de', 'Tu ventana de comida: de {a} a {b}.', { a: abre, b: inicio })}
      </Texto>
      <Boton
        texto={t('ayuno.guardar_horario', 'Guardar horario')}
        alTocar={() =>
          hacer(() => api.guardarHorarioAyuno({ protocolo, metaHoras: info?.horas ?? 14, inicioLocal: inicio }))
        }
      />
      {horario && (
        <Boton
          texto={t('ayuno.quitar_horario', 'Quitar horario')}
          clase="plano"
          alTocar={() => hacer(() => api.quitarHorarioAyuno())}
        />
      )}
    </Acordeon>
  )
}

export const PantallaAyuno: React.FC<Comun> = ({ ir, ajustes }) => {
  const t = useT()
  const c = useColores()
  const { api, activa } = useCuenta()
  const { dato, error, recargar, poner, cargando } = useDatos('ayunos', (a) => a.ayunos())
  const [pestana, setPestana] = useRecordado<'ahora' | 'historial' | 'horario'>('ayuno.pestana', 'ahora')
  const [protocolo, setProtocolo] = useState<Protocolo | null>(null)
  const [atras, setAtras] = useState(0)
  const [avanzados, setAvanzados] = useState(false)
  const { hacer: intentar, ocupado, falla } = useAccion()
  const deshacer = useDeshacer()
  const [aviso, setAviso] = useState<boolean | null>(null)
  const [hecho, setHecho] = useState<string | null>(null)
  const claveAviso = `mwas.ayuno.aviso.${activa?.userId ?? 'sin'}`
  useEffect(() => {
    void leer<boolean>(claveAviso).then((x) => setAviso(!!x))
  }, [claveAviso])
  const activo = dato?.activo ?? null
  const ahora = useAhora(!!dato)
  /** Hace la llamada; si el servidor devuelve el estado completo, se pone sin volver a pedirlo. */
  const hacer: Hacer = (f, listo) => {
    setHecho(null)
    void intentar(async () => {
      const x = await f()
      if (x && typeof x === 'object' && 'historial' in x) poner(x as MisAyunos)
      else await recargar()
      vibrar()
      if (listo) setHecho(listo)
    })
  }
  const quitarAyuno = (a: AyunoServidor) => {
    if (!dato || !api) return
    poner({ ...dato, historial: dato.historial.filter((x) => x.id !== a.id) })
    deshacer({
      texto: t('ayuno.ayuno_borrado', 'Ayuno borrado'),
      hacer: () => api.borrarAyuno(a.id).then(() => recargar()),
      volver: () => void recargar(),
    })
  }
  const quitarComida = (x: Comida) => {
    if (!dato || !api) return
    poner({ ...dato, comidas: dato.comidas?.filter((y) => y.id !== x.id) })
    deshacer({
      texto: t('ayuno.comida_borrada', 'Comida borrada'),
      hacer: () => api.borrarComida(x.id).then(() => recargar()),
      volver: () => void recargar(),
    })
  }
  const volver = { texto: t('menu.cuerpo', 'Cuerpo'), ir: () => ir('cuerpo') }
  if (!api) {
    return (
      <Pagina titulo={t('ayuno.titulo', 'Ayuno intermitente')} alVolver={volver}>
        <Vacio
          titulo={t('ayuno.cuenta', 'Entra a tu cuenta para llevar tus ayunos.')}
          accion={{ texto: t('entrar.entrar', 'Entrar'), alTocar: () => ir('entrar') }}
        />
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
  const comidas = dato?.comidas ?? []
  const horario = dato?.horario ?? null
  const momento = Math.max(ahora, Date.now())
  const estado = dato ? estadoAyuno({ activo, historial: dato.historial, horario, comidas }, momento) : null
  const horas = activo ? horasEntre(activo.inicio, momento) : 0
  const consejo = conConsejos() && activo ? consejoEntreno(horas) : null
  const elegido: Protocolo = protocolo ?? horario?.protocolo ?? PROTOCOLO_INICIAL
  const visibles = PROTOCOLOS.filter((p) => avanzados || !p.avanzado || p.id === elegido)
  const info = protocoloDe(elegido)
  const desde = atras
  const promedio = ventanaPromedio(comidas)
  const ultimo = dato?.historial[0]
  const correr = (minutos: number) => {
    if (!activo) return
    hacer(() => api.inicioAyuno(new Date(Date.parse(activo.inicio) + minutos * 60_000).toISOString()))
  }
  const pestanas: ['ahora' | 'historial' | 'horario', string][] = [
    ['ahora', t('ayuno.p_ahora', 'Ahora')],
    ['historial', t('ayuno.p_historial', 'Historial')],
    ['horario', t('ayuno.p_horario', 'Horario')],
  ]
  return (
    <Pagina titulo={t('ayuno.titulo', 'Ayuno intermitente')} alVolver={volver}>
      <Pestanas valor={pestana} opciones={pestanas} alElegir={setPestana} />
      <Aviso tipo="error" texto={falla} />
      <Aviso
        tipo="error"
        texto={error}
        accion={{ texto: t('comun.reintentar', 'Reintentar'), alTocar: () => void recargar() }}
      />
      {cargando && <Cargando />}
      <Aviso
        tipo="exito"
        texto={hecho}
        accion={{
          texto: t('comun.deshacer', 'Deshacer'),
          alTocar: () => hacer(() => api.deshacerComida(), t('ayuno.hecho_deshacer', 'Listo: todo quedó como antes.')),
        }}
      />
      {pestana === 'ahora' && dato && estado && (
        <>
          {activo && estado.tipo === 'ayunando' && (
            <Panel destacado>
              <View style={{ alignItems: 'center', gap: 8 }}>
                <Anillo
                  parte={horas / activo.metaHoras}
                  tam={240}
                  grosor={18}
                  colores={COLORES}
                  descripcion={t('ayuno.anillo', '{h} de {m} horas', { h: Math.floor(horas), m: activo.metaHoras })}
                >
                  <Texto tam="nota" color={c.tinta2}>
                    {t('ayuno.llevas', 'Llevas')}
                  </Texto>
                  <Texto tam="cifraM" peso="cifra">
                    {aHorasMin(horas)}
                  </Texto>
                  <Texto tam="nota" color={c.tinta2}>
                    {`${Math.min(100, Math.floor((horas / activo.metaHoras) * 100))} %`}
                  </Texto>
                </Anillo>
                <Texto tam="destacado" peso="fuerte" role="status">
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
                <Texto tam="nota" color={c.tinta2}>
                  {faseDe(horas).que}
                </Texto>
                <Texto tam="mini" color={c.tinta2}>
                  {t('ayuno.orientativo', 'Orientativo: cada cuerpo va a su ritmo.')}
                </Texto>
              </View>
              {horas >= 24 && (
                <Aviso texto={t('ayuno.supervision', 'Más allá de 24 h, mejor con supervisión médica.')} />
              )}
              <Aviso tipo="info" texto={consejo} />
              <Acordeon
                plano
                titulo={t('ayuno.corregir', 'Corregir')}
                resumen={t('ayuno.empezo', 'Empezó: {hora} · ¿Fue a otra hora?', {
                  hora: hora(Date.parse(activo.inicio)),
                })}
              >
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Boton texto={t('ayuno.antes15', '15 min antes')} alTocar={() => correr(-15)} style={{ flex: 1 }} />
                  <Boton
                    texto={t('ayuno.despues15', '15 min después')}
                    alTocar={() => correr(15)}
                    style={{ flex: 1 }}
                  />
                </View>
                <Confirmar
                  texto={t('ayuno.descartar', 'Lo empecé por error')}
                  pregunta={t('ayuno.seguro', 'Se borra y no cuenta. ¿Seguro?')}
                  confirmar={t('ayuno.si_descartar', 'Sí, descartar')}
                  inactivo={ocupado}
                  alConfirmar={() => hacer(() => api.descartarAyuno())}
                />
              </Acordeon>
            </Panel>
          )}
          {activo && estado.tipo === 'ayunando' && estado.automatico && (
            <Texto tam="nota" color={c.tinta2}>
              {estado.pausaHasta
                ? t(
                    'ayuno.pausa',
                    'Empezó cuando terminaste de comer, a las {a}. Si vuelves a comer antes de las {b}, cuenta como parte de tu ventana y no como ayuno.',
                    { a: hora(estado.desde), b: hora(estado.pausaHasta) },
                  )
                : t('ayuno.auto', 'Empezó solo cuando terminaste de comer, a las {a}.', { a: hora(estado.desde) })}
            </Texto>
          )}
          {activo && estado.tipo === 'ayunando' && estado.horas >= activo.metaHoras / 2 && (
            <Mascota
              pose={estado.horas >= activo.metaHoras ? 'celebra' : 'anima'}
              tam={72}
              dice={
                estado.horas >= activo.metaHoras
                  ? t('ayuno.chada_meta', '¡Meta cumplida! Cuando comas, toca «Voy a comer».')
                  : t('ayuno.chada_mitad', 'Ya pasaste la mitad. Agua y paciencia, vamos bien.')
              }
            />
          )}
          {(estado.tipo === 'ventana' || estado.tipo === 'cerrada') && <RelojVentana estado={estado} ahora={momento} />}
          <Comer key={estado.tipo} estado={estado} hacer={hacer} api={api} ocupado={ocupado} />
          {!activo && estado.tipo !== 'comiendo' && (
            <Acordeon
              plano
              titulo={t('ayuno.a_mano', 'Empezar un ayuno a mano')}
              resumen={t('ayuno.a_mano_resumen', 'Si no marcaste tus comidas: elige protocolo y desde cuándo.')}
            >
              <Chips
                rotulo={t('ayuno.protocolo', 'Protocolo')}
                valor={elegido}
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
                  texto={t(
                    'ayuno.avanzado',
                    'Es un protocolo avanzado: empieza por 14:10 o 16:8 si nunca has ayunado.',
                  )}
                />
              )}
              <Chips
                rotulo={t('ayuno.desde', 'Mi última comida fue')}
                valor={desde}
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
                inactivo={ocupado}
                alTocar={() =>
                  hacer(() =>
                    api.empezarAyuno(
                      elegido,
                      info?.horas ?? 14,
                      desde > 0 ? new Date(Date.now() - desde * 3_600_000).toISOString() : undefined,
                    ),
                  )
                }
              />
            </Acordeon>
          )}
          <ComidasDeHoy comidas={comidas} hacer={hacer} api={api} alBorrar={quitarComida} />
        </>
      )}
      {pestana === 'historial' && dato && (
        <>
          <MesDeAyunos historial={dato.historial} />
          <Semana historial={dato.historial} meta={activo?.metaHoras ?? info?.horas ?? 14} />
          {promedio && (
            <Texto tam="nota" color={c.tinta2}>
              {t('ayuno.ventana_semana', 'Esta semana sueles comer entre las {a} y las {b}.', {
                a: aReloj(promedio.primera),
                b: aReloj(promedio.ultima),
              })}
            </Texto>
          )}
          {dato.historial.length > 0 && (
            <Panel titulo={t('ayuno.ultimos', 'Últimos ayunos')}>
              <Texto tam="mini" color={c.tinta2}>
                {t('ayuno.tocar_editar', 'Toca uno para corregir sus horas o borrarlo.')}
              </Texto>
              {dato.historial.slice(0, 7).map((a) => (
                <FilaAyuno
                  key={`${a.id}-${a.inicio}-${a.fin}`}
                  a={a}
                  hacer={hacer}
                  api={api}
                  alBorrar={() => quitarAyuno(a)}
                />
              ))}
            </Panel>
          )}
          <PesoConAyuno unidades={ajustes.unidades} />
          <ComidaPasada hacer={hacer} api={api} />
          <Olvidado
            comidas={comidas}
            protocolo={horario?.protocolo ?? ultimo?.protocolo ?? PROTOCOLO_INICIAL}
            meta={horario?.metaHoras ?? ultimo?.metaHoras ?? 14}
            hacer={hacer}
            api={api}
          />
        </>
      )}
      {pestana === 'horario' && dato && (
        <>
          <Horario key={JSON.stringify(horario)} horario={horario} hacer={hacer} api={api} />
          <Texto tam="nota" color={c.tinta2}>
            {t(
              'ayuno.como_funciona',
              'Cómo funciona: toca «Voy a comer» al empezar y «Terminé de comer» al acabar. Desde ese momento tu ayuno cuenta solo, con la meta de tu horario. Si se te olvida «Terminé», a las 2 h la cierro sola.',
            )}
          </Texto>
          {conConsejos() && (
            <Texto tam="mini" color={c.tinta2}>
              {t(
                'ayuno.tip',
                'Agua, café o té sin azúcar están bien. Al comer, prioriza proteína y verduras. La fuerza 2 o 3 veces por semana ayuda a no perder músculo.',
              )}
            </Texto>
          )}
        </>
      )}
    </Pagina>
  )
}
