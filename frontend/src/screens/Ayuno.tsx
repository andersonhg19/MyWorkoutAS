import React, { useEffect, useState } from 'react'

import { Pressable, View, useWindowDimensions } from 'react-native'

import { Acordeon } from '@componentes/Acordeon'
import { Anillo } from '@componentes/Anillo'
import { Boton } from '@componentes/Boton'
import { Cargando } from '@componentes/Cargando'
import { Chips } from '@componentes/Chips'
import { Confirmar } from '@componentes/Confirmar'
import { CampoHora, HoraExacta, alMinuto } from '@componentes/HoraExacta'
import { Icono } from '@componentes/Icono'
import { Mascota } from '@componentes/Mascota'
import { Aviso, Pagina, Panel } from '@componentes/Panel'
import { Seccion } from '@componentes/Seccion'
import { Tarjeta } from '@componentes/Tarjeta'
import { Texto } from '@componentes/Texto'
import { Vacio } from '@componentes/Vacio'
import { conConsejos } from '@config'
import { useCuenta } from '@contextos/Cuenta'
import { useDeshacer } from '@contextos/Deshacer'
import { useT } from '@contextos/Idioma'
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
  comidasDelDia,
  consejoEntreno,
  estadoAyuno,
  faseDe,
  horasEntre,
  protocoloDe,
  semanaDeAyunos,
  ventanaPromedio,
} from '@logica/ayuno'
import { aDiaCorto, aFecha, aHoraCorta } from '@logica/formato'
import { useRecordado } from '@logica/recordar'
import { Punta, vistaDeAyuno } from '@logica/vistaAyuno'
import type { Api, Ayuno as AyunoServidor, Comida, HorarioAyuno, MisAyunos, Protocolo } from '@servicios/casa'
import { PALETAS, RADIO, useColores } from '@tema'
import { vibrar } from '@utils/dispositivo'

import { MesDeAyunos, PesoConAyuno } from './ayuno/MesDeAyunos'
import { ComidaPasada, ComidasDeHoy, FilaAyuno, Hacer, Olvidado, Semana } from './ayuno/Registro'
import type { Comun } from './comun'

const COLORES = { ayuno: PALETAS.ayuno, ventana: PALETAS.ventana }

/** Re-dibuja cada 30 s: el reloj sigue aunque nadie toque nada. */
const useAhora = () => {
  const [, pulso] = useState(0)
  useEffect(() => {
    const t = setInterval(() => pulso((n) => n + 1), 30_000)
    return () => clearInterval(t)
  }, [])
  return Date.now()
}

/** La meta con la que empezaría hoy: la de su horario, la última que usó o la inicial. */
const protocoloHabitual = (d: MisAyunos | undefined): Protocolo =>
  d?.horario?.protocolo ?? d?.historial[0]?.protocolo ?? PROTOCOLO_INICIAL
const horasDe = (p: Protocolo) => protocoloDe(p)?.horas ?? 14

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

/** El botón que toca en cada momento: uno solo, sin tener que leer nada. */
const principalDe = (e: EstadoAyuno): 'comer' | 'termine' | 'empezar' =>
  e.tipo === 'comiendo' ? 'termine' : e.tipo === 'ayunando' || e.tipo === 'ventana' ? 'comer' : 'empezar'

/** En Hoy: Chadacami, de qué hora a qué hora y un botón. */
export const AyunoRapido: React.FC<{ ir: (r: string) => void }> = ({ ir }) => {
  const t = useT()
  const c = useColores()
  const { api } = useCuenta()
  const { dato, recargar } = useDatos('ayunos', (a) => a.ayunos())
  const [elegido] = useRecordado<Protocolo | ''>('ayuno.protocolo', '')
  const ahora = useAhora()
  const { hacer, ocupado, falla } = useAccion()
  if (!api || !dato) return null
  const estado = estadoAyuno(dato, ahora)
  const protocolo: Protocolo = elegido || protocoloHabitual(dato)
  const v = vistaDeAyuno(estado, horasDe(protocolo), ahora, t)
  const que = principalDe(estado)
  const boton = {
    comer: { texto: t('ayuno.voy_a_comer', 'Voy a comer'), f: () => api.voyAComer() as Promise<unknown> },
    termine: { texto: t('ayuno.termine', 'Terminé de comer'), f: () => api.termineDeComer() as Promise<unknown> },
    empezar: {
      texto: t('ayuno.empezar_corto', 'Empezar ayuno'),
      f: () => api.empezarAyuno(protocolo, horasDe(protocolo)) as Promise<unknown>,
    },
  }[que]
  return (
    <Panel style={{ padding: 16 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('ayuno.titulo', 'Ayuno intermitente')}
        onPress={() => ir('cuerpo/ayuno')}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, opacity: pressed ? 0.75 : 1 })}
      >
        <Anillo parte={v.parte} tam={92} grosor={8} colores={COLORES[v.tono]} descripcion={`${v.cifra} ${v.pie}`}>
          <Mascota pose={v.pose} tam={62} />
        </Anillo>
        <View style={{ flex: 1, gap: 2 }}>
          <Texto tam="nota" color={c.tinta2}>
            {v.titulo}
          </Texto>
          <Texto tam="titulo" peso="cifra">
            {v.cifra}
          </Texto>
          <Texto tam="nota" color={c.tinta2}>
            {que === 'empezar' ? v.pie : `${aHoraCorta(v.inicio.ms)} → ${aHoraCorta(v.fin.ms)}`}
          </Texto>
        </View>
        <Icono nombre="chevron" color={c.tinta2} tam={20} />
      </Pressable>
      <Aviso texto={falla} />
      <Boton
        texto={boton.texto}
        clase={que === 'termine' ? 'principal' : 'normal'}
        inactivo={ocupado}
        alTocar={() => void hacer(boton.f, recargar)}
      />
    </Panel>
  )
}

/** Una punta del reloj: a qué hora empezó o termina, en grande y con su día. */
const Extremo: React.FC<{ p: Punta; alTocar?: () => void }> = ({ p, alTocar }) => {
  const c = useColores()
  const t = useT()
  const f = aFecha(new Date(p.ms))
  const en = (n: number) => {
    const d = new Date()
    d.setDate(d.getDate() + n)
    return aFecha(d)
  }
  const dia =
    f === en(0)
      ? t('fecha.hoy', 'Hoy')
      : f === en(-1)
        ? t('fecha.ayer', 'Ayer')
        : f === en(1)
          ? t('fecha.manana', 'Mañana')
          : aDiaCorto(p.ms)
  return (
    <Pressable
      disabled={!alTocar}
      accessibilityRole={alTocar ? 'button' : undefined}
      accessibilityLabel={
        alTocar ? t('ayuno.cambiar_x', '{r} a las {h}. Cambiar', { r: p.rotulo, h: aHoraCorta(p.ms) }) : undefined
      }
      onPress={alTocar}
      style={({ pressed }) => ({
        flex: 1,
        padding: 12,
        gap: 2,
        borderRadius: RADIO.control,
        backgroundColor: c.hundido,
        borderWidth: 1,
        borderColor: alTocar ? c.bordeCampo : 'transparent',
        opacity: pressed ? 0.75 : 1,
      })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Texto tam="mini" color={c.tinta2} style={{ flex: 1 }} numberOfLines={1}>
          {p.rotulo}
        </Texto>
        {alTocar && <Icono nombre="editar" color={c.accion} tam={16} />}
      </View>
      <Texto tam={22} peso="cifra" numberOfLines={1}>
        {aHoraCorta(p.ms)}
      </Texto>
      <Texto tam="mini" color={c.tinta2} numberOfLines={1}>
        {dia}
      </Texto>
    </Pressable>
  )
}

interface Momento {
  estado: EstadoAyuno
  activo: AyunoServidor | null
  protocolo: Protocolo
  ahora: number
  api: Api
  hacer: Hacer
  ocupado: boolean
}

/** Lo único que hay que ver: el reloj con Chadacami, de qué hora a qué hora y el botón que toca. */
const Reloj: React.FC<Momento> = ({ estado, activo, protocolo, ahora, api, hacer, ocupado }) => {
  const t = useT()
  const c = useColores()
  const { width } = useWindowDimensions()
  const meta = horasDe(protocolo)
  const v = vistaDeAyuno(estado, meta, ahora, t)
  const [otra, setOtra] = useState<number | null>(null)
  const [corrige, setCorrige] = useState<number | null>(null)
  const tam = Math.max(200, Math.min(264, width - 96))
  const ayunando = estado.tipo === 'ayunando'
  const iso = otra === null ? undefined : new Date(otra).toISOString()
  /* Una hora que aún no llega no se puede marcar; el servidor también lo revisa. */
  const futura = (ms: number | null) => ms !== null && ms > Date.now()
  /* Mientras corrige la hora, un solo botón: Guardar. */
  const que = corrige === null ? principalDe(estado) : null
  const quieto = ocupado || futura(otra)
  const marcar = (f: () => Promise<unknown>, hecho: string) => () => {
    setOtra(null)
    hacer(f, hecho)
  }
  return (
    <Panel style={{ padding: 16 }}>
      <Texto tam="titulo" peso="fuerte" role="status" style={{ textAlign: 'center' }}>
        {v.titulo}
      </Texto>
      <View style={{ alignItems: 'center' }}>
        <Anillo parte={v.parte} tam={tam} grosor={16} colores={COLORES[v.tono]} descripcion={`${v.cifra} ${v.pie}`}>
          <Mascota pose={v.pose} tam={Math.round(tam * 0.47)} />
          <Texto tam="cifraS" peso="cifra">
            {v.cifra}
          </Texto>
          <Texto tam="mini" color={c.tinta2}>
            {v.pie}
          </Texto>
        </Anillo>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Extremo
          p={v.inicio}
          alTocar={
            activo && estado.tipo === 'ayunando'
              ? () => setCorrige(corrige === null ? alMinuto(estado.desde) : null)
              : undefined
          }
        />
        <Icono nombre="chevron" color={c.tinta2} tam={18} />
        <Extremo p={v.fin} />
      </View>
      {activo && corrige !== null && (
        <View style={{ gap: 10 }}>
          <HoraExacta rotulo={t('ayuno.a_que_hora', '¿A qué hora empezó?')} ms={corrige} alCambiar={setCorrige} />
          <Boton
            texto={t('comun.guardar', 'Guardar')}
            clase="principal"
            inactivo={ocupado || futura(corrige)}
            alTocar={() => {
              setCorrige(null)
              hacer(() => api.inicioAyuno(new Date(corrige).toISOString()))
            }}
          />
          <Confirmar
            texto={t('ayuno.descartar', 'Lo empecé por error')}
            pregunta={t('ayuno.seguro', 'Se borra y no cuenta. ¿Seguro?')}
            confirmar={t('ayuno.si_descartar', 'Sí, descartar')}
            inactivo={ocupado}
            alConfirmar={() => {
              setCorrige(null)
              hacer(() => api.descartarAyuno())
            }}
          />
        </View>
      )}
      {otra !== null && <HoraExacta rotulo={t('ayuno.cual_hora', '¿A qué hora fue?')} ms={otra} alCambiar={setOtra} />}
      {(futura(otra) || futura(corrige)) && (
        <Texto color={c.aviso} role="alert">
          {t('ayuno.futura', 'Esa hora todavía no llega.')}
        </Texto>
      )}
      {que === 'termine' && (
        <Boton
          texto={t('ayuno.termine', 'Terminé de comer')}
          clase="principal"
          alto={60}
          inactivo={quieto}
          alTocar={marcar(() => api.termineDeComer(iso), t('ayuno.cuenta_ya', 'Listo: tu ayuno ya cuenta.'))}
        />
      )}
      {que && que !== 'termine' && (
        <Boton
          texto={t('ayuno.voy_a_comer', 'Voy a comer')}
          icono="comida"
          clase={que === 'comer' ? 'principal' : 'normal'}
          alto={60}
          inactivo={quieto}
          alTocar={marcar(() => api.voyAComer(iso), t('ayuno.provecho', '¡Buen provecho!'))}
        />
      )}
      {que && que !== 'termine' && !ayunando && (
        <Boton
          texto={t('ayuno.empezar_corto', 'Empezar ayuno')}
          icono="luna"
          clase={que === 'empezar' ? 'principal' : 'normal'}
          alto={60}
          inactivo={quieto}
          alTocar={marcar(
            () => api.empezarAyuno(protocolo, meta, iso),
            t('ayuno.cuenta_ya', 'Listo: tu ayuno ya cuenta.'),
          )}
        />
      )}
      {que && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' }}>
          <Boton
            texto={otra === null ? t('ayuno.otra_hora', 'Fue a otra hora') : t('ayuno.fue_ahora', 'Fue ahora')}
            clase="plano"
            tam={16}
            alto={44}
            alTocar={() => setOtra(otra === null ? alMinuto(Date.now()) : null)}
          />
          {que === 'termine' && (
            <Boton
              texto={t('ayuno.no_comi', 'No comí, fue un error')}
              clase="plano"
              tam={16}
              alto={44}
              inactivo={ocupado}
              alTocar={() => hacer(() => api.deshacerComida(), t('ayuno.como_antes', 'Todo quedó como antes.'))}
            />
          )}
        </View>
      )}
    </Panel>
  )
}

/** Cuántas horas y, si quiere, la misma hora todos los días. */
const MetaYHorario: React.FC<{
  horario: HorarioAyuno | null
  protocolo: Protocolo
  alElegir: (p: Protocolo) => void
  hacer: Hacer
  api: Api
}> = ({ horario, protocolo, alElegir, hacer, api }) => {
  const t = useT()
  const c = useColores()
  const [todos, setTodos] = useState(false)
  const [inicio, setInicio] = useState(horario?.inicioLocal ?? '20:00')
  const info = protocoloDe(protocolo)
  const horas = info?.horas ?? 14
  const [h, m] = inicio.split(':').map(Number)
  return (
    <>
      <Chips
        etiqueta={t('ayuno.protocolo', 'Protocolo')}
        valor={protocolo}
        opciones={PROTOCOLOS.filter((p) => todos || !p.avanzado || p.id === protocolo).map(
          (p) => [p.id, p.nombre] as const,
        )}
        alElegir={alElegir}
      />
      {info && (
        <Texto tam="nota" color={c.tinta2}>
          {info.para}
        </Texto>
      )}
      {conConsejos() && info?.avanzado && (
        <Aviso
          texto={t('ayuno.avanzado', 'Es un protocolo avanzado: empieza por 14:10 o 16:8 si nunca has ayunado.')}
        />
      )}
      {!todos && (
        <Boton
          texto={t('ayuno.ver_avanzados', 'Ver protocolos avanzados')}
          clase="plano"
          alto={44}
          tam={16}
          alTocar={() => setTodos(true)}
        />
      )}
      <Seccion titulo={t('ayuno.cada_dia', 'Todos los días')}>
        <Texto tam="nota" color={c.tinta2}>
          {t('ayuno.empiezo', 'Termino de cenar y empiezo a las')}
        </Texto>
        <CampoHora rotulo={t('ayuno.hora_diaria', 'Hora de empezar')} hhmm={inicio} alCambiar={setInicio} />
        <Texto tam="nota" color={c.tinta2}>
          {t('ayuno.ventana_de', 'Tu ventana de comida: de {a} a {b}.', {
            a: aReloj((h * 60 + m + horas * 60) % 1440),
            b: inicio,
          })}
        </Texto>
        <Boton
          texto={t('ayuno.guardar_horario', 'Guardar horario')}
          alTocar={() =>
            hacer(() =>
              api.guardarHorarioAyuno({
                protocolo: protocolo as HorarioAyuno['protocolo'],
                metaHoras: horas,
                inicioLocal: inicio,
              }),
            )
          }
        />
        {horario && (
          <Boton
            texto={t('ayuno.quitar_horario', 'Quitar horario')}
            clase="plano"
            alTocar={() => hacer(() => api.quitarHorarioAyuno())}
          />
        )}
      </Seccion>
    </>
  )
}

export const PantallaAyuno: React.FC<Comun> = ({ ir, ajustes }) => {
  const t = useT()
  const c = useColores()
  const { api, activa } = useCuenta()
  const { dato, error, recargar, poner, cargando } = useDatos('ayunos', (a) => a.ayunos())
  const [elegido, setElegido] = useRecordado<Protocolo | ''>('ayuno.protocolo', '')
  const { hacer: intentar, ocupado, falla } = useAccion()
  const deshacer = useDeshacer()
  const [aviso, setAviso] = useState<boolean | null>(null)
  const [hecho, setHecho] = useState<{ texto: string; volver: boolean } | null>(null)
  const claveAviso = `mwas.ayuno.aviso.${activa?.userId ?? 'sin'}`
  useEffect(() => {
    void leer<boolean>(claveAviso).then((x) => setAviso(!!x))
  }, [claveAviso])
  const ahora = useAhora()
  /** Hace la llamada; si el servidor devuelve el estado completo, se pone sin volver a pedirlo. */
  const hacer: Hacer = (f, listo) => {
    setHecho(null)
    void intentar(async () => {
      const x = await f()
      const entero = !!x && typeof x === 'object' && 'historial' in x
      if (entero) poner(x as MisAyunos)
      else await recargar()
      vibrar()
      /* Solo las comidas se pueden deshacer en el servidor. */
      if (listo) setHecho({ texto: listo, volver: entero })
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
  const titulo = t('ayuno.corto', 'Ayuno')
  if (!api) {
    return (
      <Pagina titulo={titulo} alVolver={volver}>
        <Vacio
          titulo={t('ayuno.cuenta', 'Entra a tu cuenta para llevar tus ayunos.')}
          accion={{ texto: t('entrar.entrar', 'Entrar'), alTocar: () => ir('entrar') }}
        />
      </Pagina>
    )
  }
  if (conConsejos() && aviso === false) {
    return (
      <Pagina titulo={titulo} alVolver={volver}>
        <Panel titulo={t('ayuno.antes', 'Antes de empezar')}>
          <Texto>{t('ayuno.aviso', AVISO_SALUD)}</Texto>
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
  const estado = dato ? estadoAyuno(dato, ahora) : null
  const ayunando = estado?.tipo === 'ayunando' ? estado : null
  const protocolo: Protocolo = elegido || protocoloHabitual(dato)
  const meta = dato?.activo?.metaHoras ?? horasDe(protocolo)
  const deHoy = comidasDelDia(comidas).length
  const promedio = ventanaPromedio(comidas)
  const consejo = conConsejos() && ayunando ? consejoEntreno(ayunando.horas) : null
  return (
    <Pagina titulo={titulo} alVolver={volver}>
      <Aviso tipo="error" texto={falla} />
      <Aviso
        tipo="error"
        texto={error}
        accion={{ texto: t('comun.reintentar', 'Reintentar'), alTocar: () => void recargar() }}
      />
      {cargando && <Cargando />}
      {dato && estado && (
        <>
          <Reloj
            key={`${estado.tipo}-${dato.activo?.id ?? ''}`}
            estado={estado}
            activo={dato.activo}
            protocolo={protocolo}
            ahora={ahora}
            api={api}
            hacer={hacer}
            ocupado={ocupado}
          />
          <Aviso
            tipo="exito"
            texto={hecho?.texto ?? null}
            accion={
              hecho?.volver
                ? {
                    texto: t('comun.deshacer', 'Deshacer'),
                    alTocar: () => hacer(() => api.deshacerComida(), t('ayuno.como_antes', 'Todo quedó como antes.')),
                  }
                : undefined
            }
          />
          <Acordeon
            titulo={t('ayuno.mi_meta', 'Mi meta')}
            resumen={
              horario
                ? t('ayuno.horario_si', '{p} · ayuno desde las {h}', { p: protocolo, h: horario.inicioLocal })
                : (protocoloDe(protocolo)?.nombre ?? protocolo)
            }
          >
            <MetaYHorario
              key={horario?.inicioLocal ?? 'sin'}
              horario={horario}
              protocolo={protocolo}
              alElegir={setElegido}
              hacer={hacer}
              api={api}
            />
          </Acordeon>
          <Acordeon
            titulo={t('ayuno.comidas', 'Comidas de hoy')}
            resumen={deHoy ? t('ayuno.anotadas', 'Anotadas: {n}', { n: deHoy }) : t('ayuno.ninguna', 'Ninguna todavía')}
          >
            <ComidasDeHoy comidas={comidas} hacer={hacer} api={api} alBorrar={quitarComida} />
            <Boton
              texto={t('ayuno.sin_calorias', 'Tomé algo sin calorías')}
              icono="cafe"
              inactivo={ocupado}
              alTocar={() => hacer(() => api.anotarComida('sin_calorias'))}
            />
          </Acordeon>
          <Acordeon
            titulo={t('ayuno.olvide', 'Olvidé anotar algo')}
            resumen={t('ayuno.olvide_que', 'Una comida o un ayuno')}
          >
            <ComidaPasada hacer={hacer} api={api} />
            <Olvidado comidas={comidas} protocolo={protocolo} meta={horasDe(protocolo)} hacer={hacer} api={api} />
          </Acordeon>
          <Acordeon
            titulo={t('ayuno.p_historial', 'Historial')}
            resumen={t('ayuno.esta_semana', 'Cumplidos esta semana: {n}', {
              n: semanaDeAyunos(dato.historial).cumplidos,
            })}
          >
            <MesDeAyunos historial={dato.historial} />
            <Semana historial={dato.historial} meta={meta} />
            {promedio && (
              <Texto tam="nota" color={c.tinta2}>
                {t('ayuno.ventana_semana', 'Esta semana sueles comer entre las {a} y las {b}.', {
                  a: aReloj(promedio.primera),
                  b: aReloj(promedio.ultima),
                })}
              </Texto>
            )}
            {dato.historial.length > 0 && (
              <Seccion titulo={t('ayuno.ultimos', 'Últimos ayunos')}>
                {dato.historial.slice(0, 7).map((a) => (
                  <FilaAyuno
                    key={`${a.id}-${a.inicio}-${a.fin}`}
                    a={a}
                    hacer={hacer}
                    api={api}
                    alBorrar={() => quitarAyuno(a)}
                  />
                ))}
              </Seccion>
            )}
            <PesoConAyuno unidades={ajustes.unidades} />
          </Acordeon>
          {ayunando && (
            <Acordeon titulo={t('ayuno.en_tu_cuerpo', 'En tu cuerpo')} resumen={faseDe(ayunando.horas).nombre}>
              <Texto>{faseDe(ayunando.horas).que}</Texto>
              {ayunando.pausaHasta && (
                <Texto tam="nota" color={c.tinta2}>
                  {t('ayuno.aun_ventana', 'Si vuelves a comer antes de las {b}, cuenta como parte de tu ventana.', {
                    b: aHoraCorta(ayunando.pausaHasta),
                  })}
                </Texto>
              )}
              <Aviso tipo="info" texto={consejo} />
              <Texto tam="mini" color={c.tinta2}>
                {t('ayuno.orientativo', 'Orientativo: cada cuerpo va a su ritmo.')}
              </Texto>
            </Acordeon>
          )}
          {ayunando && ayunando.horas >= 24 && (
            <Aviso texto={t('ayuno.supervision', 'Más allá de 24 h, mejor con supervisión médica.')} />
          )}
        </>
      )}
    </Pagina>
  )
}
