/* Fuerza como la cinta: un catálogo de programas citados que la persona ELIGE (lugar, nivel, objetivo), las
   herramientas se marcan una vez al empezar y cada sesión se guía ejercicio por ejercicio con fotos, pasos,
   errores comunes y voz. La app no puede medir la fuerza: solo cuenta lo que la persona confirma. */
import React, { useEffect, useMemo, useState } from 'react'

import { Image, Pressable, View } from 'react-native'

import { Acordeon } from '@componentes/Acordeon'
import { Boton } from '@componentes/Boton'
import { Confirmar } from '@componentes/Confirmar'
import { Enlace } from '@componentes/Enlace'
import { Filtros, GrupoFiltro, TODOS, Valores } from '@componentes/Filtros'
import { Mascota } from '@componentes/Mascota'
import { Movimiento } from '@componentes/Movimiento'
import { Aviso, Contador, Opciones, Pagina, Panel } from '@componentes/Panel'
import { Portada } from '@componentes/Portada'
import { FinDeEntreno, Hecha, PreguntaHecha } from '@componentes/PreguntaHecha'
import { Tarjeta } from '@componentes/Tarjeta'
import { Texto } from '@componentes/Texto'
import { Vacio } from '@componentes/Vacio'
import { useCuenta, useSexo } from '@contextos/Cuenta'
import { useT } from '@contextos/Idioma'
import { useAccion } from '@hooks/useAccion'
import { useGuardarPerfil } from '@hooks/useGuardarPerfil'
import { useMenosMovimiento } from '@hooks/useMenosMovimiento'
import { aFecha, uuid } from '@logica/formato'
import { guardarManual } from '@logica/manual'
import { MiFuerza, aplicarProgreso, avanzar, circuitoARutina, empezarPrograma, sesionDeHoy } from '@logica/miFuerza'
import { useRecordado } from '@logica/recordar'
import { RADIO, useColores } from '@tema'
import { decir, mantenerPantalla, pitar } from '@utils/dispositivo'
import { mensajeDe } from '@utils/errores'

import {
  EjercicioDeSesion,
  NOMBRE_IMPLEMENTO,
  NOMBRE_NIVEL,
  NOMBRE_OBJETIVO,
  Programa,
  RegistroSerie,
  SesionArmada,
  esPreparacion,
  fotosDe,
  implementosIniciales,
  kcalNetasSesion,
  programaDe,
  sugerirProgramas,
} from '../fuerza'
import type { Objetivo } from '../fuerza'
import type { Ejercicio, Implemento, Lugar, NivelPersona } from '../fuerza/tipos'
import { EnCurso, usePasar } from './Rutina'
import type { Comun } from './comun'

const NOMBRE_LUGAR: Record<Lugar, string> = { casa: 'En casa', gimnasio: 'En el gimnasio' }
const EVIDENCIA: Record<Programa['evidencia'], string> = {
  alta: 'Evidencia alta',
  media: 'Evidencia media',
  baja: 'Evidencia baja',
}
const ORIGEN: Record<Programa['origen'], string> = {
  publicado: 'Programa publicado',
  adaptado: 'Adaptado de estudios',
  propio: 'Diseño propio con base en estudios',
}

/* ------------------------------------------------------------------ Estado en el perfil */

export const useMiFuerza = () => {
  const { perfil } = useCuenta()
  const guardarPerfil = useGuardarPerfil()
  const entreno = perfil?.entreno as { fuerza?: MiFuerza; equipo?: Implemento[] } | undefined
  const guardar = (nueva: MiFuerza | undefined, equipo?: Implemento[]) =>
    guardarPerfil({ entreno: equipo ? { fuerza: nueva, equipo } : { fuerza: nueva } })
  return { mia: entreno?.fuerza, equipo: entreno?.equipo, guardar, pesoKg: perfil?.pesoKg }
}

/* ------------------------------------------------------------------ Piezas */

/** Las dos fotos del ejercicio (inicio y final) se alternan como un GIF; sin foto, la figura animada. */
export const Gesto: React.FC<{ ejercicio: Ejercicio; alto?: number }> = ({ ejercicio, alto = 240 }) => {
  const c = useColores()
  const t = useT()
  const fotos = fotosDe(ejercicio.id)
  const quieto = useMenosMovimiento()
  const [fin, setFin] = useState(false)
  useEffect(() => {
    /* Con «reducir movimiento» no alterna: queda la foto del gesto terminado. */
    if (!fotos || quieto) return
    const r = setInterval(() => setFin((x) => !x), 1300)
    return () => clearInterval(r)
  }, [fotos, quieto])
  return (
    <View
      style={{
        height: alto,
        borderRadius: RADIO.panel,
        overflow: 'hidden',
        backgroundColor: fotos ? c.fondoFoto : c.hundido,
        alignItems: 'center',
        justifyContent: 'center',
      }}
      accessible
      accessibilityRole="image"
      accessibilityLabel={t('fuerza.como_n', 'Cómo se hace: {n}', { n: ejercicio.nombre })}
    >
      {fotos ? (
        <Image
          source={fin || quieto ? fotos.fin : fotos.inicio}
          style={{ width: '100%', height: '100%' }}
          resizeMode="contain"
        />
      ) : (
        <Movimiento nombre={ejercicio.nombre} tam={alto - 20} />
      )}
    </View>
  )
}

const Miniatura: React.FC<{ ejercicio: Ejercicio }> = ({ ejercicio }) => {
  const c = useColores()
  const fotos = fotosDe(ejercicio.id)
  return (
    <View
      style={{
        width: 56,
        height: 56,
        borderRadius: RADIO.mini,
        overflow: 'hidden',
        backgroundColor: fotos ? c.fondoFoto : c.hundido,
      }}
    >
      {fotos ? (
        <Image source={fotos.inicio} style={{ width: 56, height: 56 }} resizeMode="contain" />
      ) : (
        <Movimiento nombre={ejercicio.nombre} tam={56} quieto />
      )}
    </View>
  )
}

const dosisDe = (e: EjercicioDeSesion): string => {
  const lado = e.ejercicio.porLado ? ' por lado' : ''
  return e.ejercicio.tipo === 'tiempo'
    ? `${e.series} × ${e.segMin}-${e.segMax} s${lado}`
    : `${e.series} × ${e.repsMin}-${e.repsMax}${lado}`
}

/** Pasos, errores, seguridad y respiración, con "Léemelo". */
const FichaTecnica: React.FC<{ ejercicio: Ejercicio; abierta?: boolean }> = ({ ejercicio: e, abierta }) => {
  const c = useColores()
  const t = useT()
  const leer = () =>
    decir(
      [e.nombre, e.tecnica.preparacion, ...e.tecnica.pasos, `Cuidado: ${e.tecnica.errores.join('. ')}`].join('. '),
      true,
    )
  return (
    <Acordeon
      titulo={t('fuerza.como', 'Cómo se hace')}
      resumen={`${e.tecnica.pasos.length} pasos`}
      abierto={abierta}
      key={e.id}
    >
      <Texto tam="nota" color={c.tinta2}>
        {e.tecnica.preparacion}
      </Texto>
      {e.tecnica.pasos.map((p, n) => (
        <View key={p} style={{ flexDirection: 'row', gap: 10 }}>
          <Texto peso="cifra" color={c.accion}>{`${n + 1}`}</Texto>
          <Texto style={{ flex: 1 }}>{p}</Texto>
        </View>
      ))}
      <Texto peso="fuerte">{t('fuerza.errores', 'Errores comunes')}</Texto>
      {e.tecnica.errores.map((x) => (
        <Texto key={x} tam="nota">{`• ${x}`}</Texto>
      ))}
      <Texto tam="nota" color={c.tinta2}>{`${t('fuerza.respira', 'Respira')}: ${e.tecnica.respiracion}`}</Texto>
      <Aviso texto={e.tecnica.seguridad} />
      <Boton texto={t('fuerza.leeme', 'Léemelo en voz alta')} clase="plano" alTocar={leer} />
    </Acordeon>
  )
}

/* ------------------------------------------------------------------ Catálogo */

export const TarjetaFuerza: React.FC<{ ir: (r: string) => void }> = ({ ir }) => {
  const t = useT()
  const { mia } = useMiFuerza()
  const programa = mia ? programaDe(mia.id) : undefined
  return (
    <Tarjeta
      tipo="fuerza"
      pose="pesa"
      marca={programa ? t('fuerza.tu_programa', 'Tu programa') : t('fuerza.marca', 'Programas')}
      titulo={programa ? programa.nombre : t('fuerza.titulo', 'Fuerza en casa o en el gimnasio')}
      sub={
        programa && mia
          ? t('fuerza.semana_n', 'Semana {s} de {n} · sesión {x}', {
              s: mia.semana,
              n: programa.semanas,
              x: mia.sesion,
            })
          : t('fuerza.sub', 'Elige un programa por lugar, nivel y lo que quieres trabajar.')
      }
      etiqueta={t('fuerza.titulo', 'Fuerza en casa o en el gimnasio')}
      alTocar={() => ir('planes/fuerza')}
    />
  )
}

/** Un programa en una lista: nombre, ficha corta y evidencia. */
export const TarjetaPrograma: React.FC<{ p: Programa; recomendado?: boolean; ir: (r: string) => void }> = ({
  p,
  recomendado,
  ir,
}) => {
  const t = useT()
  const c = useColores()
  return (
    <Pressable
      onPress={() => ir(`planes/fuerza-programa-${p.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`${p.nombre}${recomendado ? ', recomendado' : ''}`}
      style={{ padding: 14, borderRadius: RADIO.panel, backgroundColor: c.hundido, gap: 4 }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Texto peso="fuerte" tam="destacado" style={{ flex: 1 }}>
          {p.nombre}
        </Texto>
        {recomendado && (
          <Texto tam="mini" peso="fuerte" color={c.accion}>
            {t('fuerza.recomendado', 'RECOMENDADO')}
          </Texto>
        )}
      </View>
      <Texto tam="nota" color={c.tinta2}>
        {[
          p.niveles.map((n) => NOMBRE_NIVEL[n]).join(' / '),
          `${p.diasPorSemana} días/sem`,
          `${p.semanas} semanas`,
          `${p.minutos[0]}-${p.minutos[1]} min`,
          p.lugares.map((l) => NOMBRE_LUGAR[l]).join(' o '),
        ].join(' · ')}
      </Texto>
      <Texto tam="nota">{p.resumen}</Texto>
      <Texto tam="mini" color={c.tinta2}>{`${EVIDENCIA[p.evidencia]} · ${ORIGEN[p.origen]}`}</Texto>
    </Pressable>
  )
}

/** Si se puede hacer completo con lo que la persona dijo que tiene. */
const alcanza = (p: Programa, tengo: Implemento[]) =>
  p.soloCuerpo || p.lugares.some((l) => (p.implementos[l]?.minimos ?? []).every((i) => tengo.includes(i)))

const Catalogo: React.FC<{ ir: (r: string) => void }> = ({ ir }) => {
  const t = useT()
  const { equipo } = useMiFuerza()
  const sexo = useSexo() ?? 'X'
  const [valores, setValores] = useRecordado<Valores>('planes.fuerza.filtros', {
    lugar: TODOS,
    nivel: TODOS,
    objetivo: TODOS,
    equipo: TODOS,
  })
  /* Preparación física tiene su sección: aquí solo fuerza. */
  const sugerir = (v: Valores) => {
    const r = sugerirProgramas({
      lugar: v.lugar === TODOS ? undefined : (v.lugar as Lugar),
      nivel: v.nivel === TODOS ? undefined : (v.nivel as NivelPersona),
      objetivo: v.objetivo === TODOS ? undefined : (v.objetivo as Objetivo),
      sexo,
    })
    return {
      ...r,
      programas: r.programas.filter((p) => !esPreparacion(p) && (v.equipo !== 'mio' || !equipo || alcanza(p, equipo))),
    }
  }
  const { programas, recomendado } = sugerir(valores)
  const grupos: GrupoFiltro[] = [
    {
      clave: 'lugar',
      rotulo: t('fuerza.donde', 'Dónde'),
      opciones: [
        [TODOS, 'Todos'] as const,
        ...(['casa', 'gimnasio'] as const).map((l) => [l, NOMBRE_LUGAR[l]] as const),
      ],
    },
    {
      clave: 'nivel',
      rotulo: t('fuerza.nivel', 'Nivel'),
      opciones: [
        [TODOS, 'Todos'] as const,
        ...(['principiante', 'intermedio', 'avanzado'] as const).map((n) => [n, NOMBRE_NIVEL[n]] as const),
      ],
    },
    {
      clave: 'objetivo',
      rotulo: t('fuerza.objetivo', 'Qué quieres trabajar'),
      opciones: [
        [TODOS, 'Todo'] as const,
        ...(Object.keys(NOMBRE_OBJETIVO) as Objetivo[])
          .filter((o) => o !== 'preparacion')
          .map((o) => [o, NOMBRE_OBJETIVO[o]] as const),
      ],
    },
    /* Solo cuando ya marcó alguna vez lo que tiene: antes no hay con qué comparar. */
    ...(equipo
      ? [
          {
            clave: 'equipo',
            rotulo: t('fuerza.equipo', 'Equipo'),
            opciones: [[TODOS, 'Todo'] as const, ['mio', t('fuerza.equipo_mio', 'Solo con lo que tengo')] as const],
          },
        ]
      : []),
  ]
  return (
    <Panel titulo={t('fuerza.programas', 'Programas de fuerza')}>
      <Filtros
        grupos={grupos}
        valores={valores}
        alCambiar={setValores}
        contar={(v) => sugerir(v).programas.length}
        nombre={[t('fuerza.programa', 'programa'), t('fuerza.programas_min', 'programas')]}
      />
      {programas.map((p) => (
        <TarjetaPrograma key={p.id} p={p} recomendado={p.id === recomendado} ir={ir} />
      ))}
      {!programas.length && (
        <Vacio
          titulo={t('fuerza.ninguno', 'Ningún programa con esos filtros. Prueba quitar uno.')}
          accion={{
            texto: t('filtros.quitar_todos', 'Quitar los filtros'),
            alTocar: () => setValores({ lugar: TODOS, nivel: TODOS, objetivo: TODOS, equipo: TODOS }),
          }}
        />
      )}
    </Panel>
  )
}

/* ------------------------------------------------------------------ Detalle y arranque */

/** Las herramientas que el programa usa y que se suelen tener en ese lugar: la persona corrige la lista. */
const delPrograma = (p: Programa, lugar: Lugar, tengo?: Implemento[]): Implemento[] => {
  const x = p.implementos[lugar]
  if (!x) return []
  /* En casa manda lo que ya dijo que tiene; un gimnasio es otro sitio. */
  if (tengo && lugar === 'casa') return [...x.minimos, ...x.opcionales].filter((i) => tengo.includes(i))
  const tipicas = implementosIniciales(lugar)
  return [...new Set([...x.minimos, ...x.opcionales.filter((i) => tipicas.includes(i))])]
}

const DetallePrograma: React.FC<{ id: string; ir: (r: string) => void }> = ({ id, ir }) => {
  const t = useT()
  const c = useColores()
  const { mia, guardar, equipo: tengo } = useMiFuerza()
  const p = programaDe(id)
  const mismo = mia?.id === id ? mia : undefined
  const [lugar, setLugar] = useState<Lugar>(mismo?.lugar ?? p?.lugares[0] ?? 'casa')
  const [nivel, setNivel] = useState<NivelPersona>(mismo?.nivel ?? p?.niveles[0] ?? 'principiante')
  const [hay, setHay] = useState<Implemento[]>(
    () => mismo?.implementos ?? (p ? delPrograma(p, p.lugares[0], tengo) : []),
  )
  const [rodilla, setRodilla] = useState(!!mismo?.cuidarRodilla)
  const [suelo, setSuelo] = useState(!!mismo?.evitarSuelo)
  const { hacer, ocupado, falla: error } = useAccion()
  if (!p) return null
  const volver = { texto: t('fuerza.titulo_corto', 'Fuerza'), ir: () => ir('planes/fuerza') }
  const conLugar = p.implementos[lugar]
  const faltan = (conLugar?.minimos ?? []).filter((i) => !hay.includes(i))
  const elegibles = [...new Set([...(conLugar?.minimos ?? []), ...(conLugar?.opcionales ?? [])])]
  const empezar = () => {
    const ajustes = {
      nivel,
      lugar,
      implementos: hay,
      cuidarRodilla: rodilla || undefined,
      evitarSuelo: suelo || undefined,
    }
    /* Lo marcado aquí es «mi equipo» para los demás programas; lo que este no menciona se conserva. */
    const equipo = [...new Set([...(tengo ?? []).filter((i) => !elegibles.includes(i)), ...hay])]
    /* Si ya lo seguía, cambian los ajustes y se conserva el avance. */
    void hacer(
      () =>
        guardar(mismo ? { ...mismo, ...ajustes } : empezarPrograma({ id: p.id, ...ajustes, empezo: aFecha() }), equipo),
      () => ir('planes/fuerza'),
    )
  }
  return (
    <Pagina titulo={p.nombre} alVolver={volver}>
      <Aviso tipo="error" texto={error} />
      <Portada
        grupo="fuerza"
        semilla={p.id}
        encima={`${p.semanas} semanas · ${p.diasPorSemana} días por semana · ${p.minutos[0]}-${p.minutos[1]} min`}
        titulo={p.nombre}
        sub={p.resumen}
        alto={240}
      />
      <Panel>
        <Texto>{p.paraQuien}</Texto>
        <Texto tam="nota" color={c.tinta2}>
          {p.sesiones.map((s) => (s.nombre.startsWith(`${s.id} · `) ? s.nombre : `${s.id} · ${s.nombre}`)).join('\n')}
        </Texto>
        <Texto tam="nota" color={c.tinta2}>
          {p.progresion.texto}
        </Texto>
        {p.avisos.map((a) => (
          <Aviso key={a} texto={a} />
        ))}
      </Panel>
      <Acordeon
        titulo={t('fuerza.de_donde', '¿De dónde sale?')}
        resumen={`${EVIDENCIA[p.evidencia]} · ${ORIGEN[p.origen]}`}
      >
        <Texto tam="nota">{p.evidenciaTexto}</Texto>
        <Texto tam="nota" color={c.tinta2}>{`${t('fuerza.nuestro', 'Lo nuestro')}: ${p.adaptacion}`}</Texto>
        {p.fuentes.map((f) => (
          <Enlace key={f.url} texto={f.cita} url={f.url} />
        ))}
      </Acordeon>
      <Panel titulo={mismo ? t('fuerza.ajustes', 'Tus ajustes') : t('fuerza.empieza', 'Para empezar')} destacado>
        {p.lugares.length > 1 && (
          <Opciones
            rotulo={t('fuerza.donde_entrenas', '¿Dónde lo harás?')}
            valor={lugar}
            opciones={p.lugares.map((l) => [l, NOMBRE_LUGAR[l]] as const)}
            alElegir={(l) => {
              setLugar(l)
              setHay(delPrograma(p, l, tengo))
            }}
          />
        )}
        {p.niveles.length > 1 && (
          <Opciones
            rotulo={t('fuerza.tu_nivel', 'Tu nivel')}
            valor={nivel}
            opciones={p.niveles.map((n) => [n, NOMBRE_NIVEL[n]] as const)}
            alElegir={setNivel}
          />
        )}
        {elegibles.length > 0 && (
          <Opciones
            rotulo={t('fuerza.que_tienes', '¿Qué tienes? Toca para marcar o quitar')}
            valor={hay}
            opciones={elegibles.map((i) => [i, NOMBRE_IMPLEMENTO[i]] as const)}
            alElegir={(i) => setHay((x) => (x.includes(i) ? x.filter((y) => y !== i) : [...x, i]))}
          />
        )}
        {p.soloCuerpo && (
          <Texto tam="nota" color={c.tinta2}>
            {t('fuerza.solo_cuerpo', 'También funciona solo con tu cuerpo.')}
          </Texto>
        )}
        {faltan.length > 0 && (
          <Aviso
            texto={t('fuerza.faltan', 'Este programa pide: {x}. Sin eso, se cambian por ejercicios parecidos.', {
              x: faltan.map((i) => NOMBRE_IMPLEMENTO[i]).join(', '),
            })}
          />
        )}
        <Opciones
          rotulo={t('fuerza.cuidados', 'Cuidados')}
          valor={[...(rodilla ? ['rodilla'] : []), ...(suelo ? ['suelo'] : [])]}
          opciones={[
            ['rodilla', t('fuerza.cuidar_rodilla', 'Cuidar mis rodillas')],
            ['suelo', t('fuerza.evitar_suelo', 'Me cuesta bajar al suelo')],
          ]}
          alElegir={(x) => (x === 'rodilla' ? setRodilla((v) => !v) : setSuelo((v) => !v))}
        />
        {mia && !mismo && (
          <Texto tam="nota" color={c.tinta2}>
            {t('fuerza.reemplaza', 'Reemplaza a tu programa actual: {p}.', { p: programaDe(mia.id)?.nombre ?? '' })}
          </Texto>
        )}
        <Boton
          texto={mismo ? t('fuerza.guardar', 'Guardar ajustes') : t('fuerza.empezar_programa', 'Empezar este programa')}
          clase="principal"
          alto={60}
          inactivo={ocupado}
          alTocar={empezar}
        />
      </Panel>
    </Pagina>
  )
}

/* ------------------------------------------------------------------ Inicio de fuerza */

const InicioFuerza: React.FC<Comun> = ({ ir }) => {
  const t = useT()
  const c = useColores()
  const { mia, guardar } = useMiFuerza()
  const programa = mia ? programaDe(mia.id) : undefined
  const sesion = useMemo(() => (mia && !mia.terminado ? sesionDeHoy(mia) : null), [mia])
  const { hacer, ocupado, falla: error } = useAccion()
  const dejar = () => void hacer(() => guardar(undefined))
  const fase =
    sesion?.fase === 'tecnica' ? ' · semana de técnica' : sesion?.fase === 'descarga' ? ' · semana suave' : ''
  return (
    <Pagina
      titulo={t('fuerza.titulo_corto', 'Fuerza')}
      alVolver={{ texto: t('menu.planes', 'Planes'), ir: () => ir('planes') }}
    >
      <Aviso tipo="error" texto={error} />
      {mia && programa && sesion && (
        <>
          <Portada
            grupo="fuerza"
            semilla={`${programa.id}${sesion.plantilla}`}
            encima={`${programa.nombre} · semana ${mia.semana} de ${programa.semanas}`}
            titulo={t('fuerza.sesion_titulo', 'Sesión {a}: {n}', {
              a: sesion.plantilla,
              n: sesion.nombre.replace(/^[A-Z] · /, ''),
            })}
            sub={`${sesion.ejercicios.length} ejercicios · ~${sesion.minutos} min${fase}`}
            boton={t('fuerza.empezar', 'Empezar')}
            alTocar={() => ir('planes/fuerza-sesion')}
          />
          {sesion.fase === 'tecnica' && (
            <Panel>
              <Mascota
                pose="pesa"
                tam={90}
                dice={t(
                  'fuerza.tecnica_chada',
                  'Estas semanas son para aprender el gesto con poca carga. Mira las fotos y los pasos: primero bien, luego más.',
                )}
              />
            </Panel>
          )}
          <Panel titulo={t('fuerza.hoy', 'Lo de hoy')}>
            {sesion.ejercicios.map((e) => (
              <View key={e.clave} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                <Miniatura ejercicio={e.ejercicio} />
                <View style={{ flex: 1 }}>
                  <Texto peso="fuerte">{e.ejercicio.nombre}</Texto>
                  <Texto tam="nota" color={c.tinta2}>
                    {[
                      e.hueco.enfasis,
                      mia.ultimas?.[e.ejercicio.id]?.kg ? `última: ${mia.ultimas[e.ejercicio.id].kg} kg` : '',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Texto>
                </View>
                <Texto tam="texto" peso="cifra">
                  {dosisDe(e)}
                </Texto>
              </View>
            ))}
            {sesion.avisos.map((a) => (
              <Aviso key={a} texto={a} />
            ))}
          </Panel>
          <Acordeon
            titulo={t('fuerza.mi_programa', 'Mi programa')}
            resumen={`${NOMBRE_NIVEL[mia.nivel]} · ${NOMBRE_LUGAR[mia.lugar]} · ${mia.hechas} hechas`}
          >
            <Texto tam="nota" color={c.tinta2}>
              {mia.implementos.length
                ? mia.implementos.map((i) => NOMBRE_IMPLEMENTO[i]).join(', ')
                : t('fuerza.cuerpo', 'Solo tu cuerpo')}
            </Texto>
            <Boton
              texto={t('fuerza.cambiar_ajustes', 'Cambiar nivel o herramientas')}
              alTocar={() => ir(`planes/fuerza-programa-${mia.id}`)}
            />
            <Confirmar
              texto={t('fuerza.dejar', 'Dejar este programa')}
              pregunta={t(
                'fuerza.dejar_seguro',
                'Pierdes la semana en la que vas y tus marcas de este programa. Tus entrenos hechos se conservan.',
              )}
              confirmar={t('fuerza.si_dejar', 'Sí, dejar el programa')}
              inactivo={ocupado}
              alConfirmar={dejar}
            />
          </Acordeon>
        </>
      )}
      {mia?.terminado && programa && (
        <Panel destacado>
          <Mascota
            pose="celebra"
            tam={120}
            dice={t('fuerza.terminado', '¡Terminaste {p}! Elige el siguiente: sube de nivel o cambia de objetivo.', {
              p: programa.nombre,
            })}
          />
          <Boton texto={t('fuerza.dejar', 'Dejar este programa')} clase="plano" alTocar={dejar} />
        </Panel>
      )}
      {!mia && (
        <Panel>
          <Mascota
            pose="hola"
            tam={90}
            dice={t(
              'fuerza.elige_chada',
              'Elige dónde entrenas, tu nivel y qué quieres trabajar. Yo te guío ejercicio por ejercicio, con fotos.',
            )}
          />
        </Panel>
      )}
      <Catalogo ir={ir} />
    </Pagina>
  )
}

/* ------------------------------------------------------------------ Sesión guiada */

interface Fin {
  segundos: number
  kcal: number
  hecha?: Hecha
}

interface Curso {
  n: number
  serie: number
  series: RegistroSerie[]
  inicio: string
}
const SEIS_H = 6 * 3_600_000
const cursoNuevo = (): Curso => ({ n: 0, serie: 1, series: [], inicio: new Date().toISOString() })

const SesionGuiada: React.FC<Comun> = ({ ir, ajustes }) => {
  const t = useT()
  const c = useColores()
  const { activa, subir } = useCuenta()
  const { mia, guardar, pesoKg } = useMiFuerza()
  const [sesion, setSesion] = useState<SesionArmada | null>(() => (mia ? sesionDeHoy(mia) : null))
  /* Dónde va la sesión: sobrevive a tocar otra pestaña o recargar la página. Más de 6 h después, empieza de nuevo. */
  const clave = mia ? `fuerza.curso.${mia.id}.${mia.semana}.${mia.sesion}` : 'fuerza.curso'
  const [guardado, setCurso] = useRecordado<Curso>(clave, cursoNuevo())
  const curso = Date.now() - Date.parse(guardado.inicio) < SEIS_H ? guardado : cursoNuevo()
  const { n, serie, series } = curso
  const inicio = new Date(curso.inicio)
  const [retomada] = useState(() => curso.series.length > 0)
  const [reps, setReps] = useState(10)
  const [kg, setKg] = useState(0)
  const [descanso, setDescanso] = useState(0)
  const [fin, setFin] = useState<Fin | null>(null)
  const [noGuardo, setNoGuardo] = useState<string | null>(null)
  const actual = sesion?.ejercicios[n]
  const kgCuerpo = pesoKg ?? ajustes.pesoKg

  useEffect(() => mantenerPantalla(), [])
  usePasar(descanso > 0, (dt) =>
    setDescanso((x) => {
      const y = Math.max(0, x - dt)
      const s = Math.ceil(y)
      if (s !== Math.ceil(x) && s >= 1 && s <= 3) pitar(s === 1)
      return y
    }),
  )

  /* Al cambiar de ejercicio propone lo de la última vez. */
  const idActual = actual?.ejercicio.id
  useEffect(() => {
    if (!actual) return
    const u = mia?.ultimas?.[actual.ejercicio.id]
    setReps(actual.ejercicio.tipo === 'tiempo' ? (u?.seg ?? actual.segMin) : (u?.reps ?? actual.repsMin))
    setKg(u?.kg ?? 0)
    decir(`${actual.ejercicio.nombre}. ${actual.series} series`)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al cambiar de ejercicio
  }, [idActual])

  const volver = { texto: t('fuerza.titulo_corto', 'Fuerza'), ir: () => ir('planes/fuerza') }
  if (!mia || !sesion) {
    return (
      <Pagina titulo={t('fuerza.titulo_corto', 'Fuerza')} alVolver={volver}>
        <Vacio
          pose="pesa"
          titulo={t('fuerza.sin_programa', 'Primero elige un programa.')}
          accion={{ texto: t('fuerza.ver_programas', 'Ver programas'), alTocar: () => ir('planes/fuerza') }}
        />
      </Pagina>
    )
  }

  /* Los circuitos van con el reloj de las rutinas, que ya pregunta si se hicieron y guarda. */
  const rutina = circuitoARutina(sesion)
  if (rutina) {
    return (
      <EnCurso
        rutina={rutina}
        pesoKg={kgCuerpo}
        alSalir={() => ir('planes/fuerza')}
        alConfirmar={(hecha) => {
          if (hecha !== 'no') void guardar(avanzar(mia)).catch(() => undefined)
        }}
      />
    )
  }

  const terminar = () => {
    const segundos = Math.round((Date.now() - inicio.getTime()) / 1000)
    const kcal = kcalNetasSesion(sesion, kgCuerpo, segundos / 60).kcal
    setFin({ segundos, kcal })
    decir(t('fuerza.voz_fin', '¡Terminaste! ¿La hiciste completa?'))
  }

  const confirmar = async (hecha: Hecha) => {
    if (!fin) return
    setFin({ ...fin, hecha })
    if (hecha === 'no' || !series.length) {
      setCurso(cursoNuevo())
      return
    }
    const parte = hecha === 'si' ? 1 : 0.5
    await guardarManual({
      id: uuid(),
      inicio,
      fin: new Date(),
      nombre: `${programaDe(mia.id)?.nombre ?? 'Fuerza'} · ${sesion.nombre}`.slice(0, 80),
      segundos: Math.round(fin.segundos * parte),
      kcal: Math.round(fin.kcal * parte),
      planRef: `F-${mia.id}`.slice(0, 40),
      usuario: activa?.userId,
    }).catch(() => undefined)
    if (activa) void subir().catch(() => undefined)
    await guardarProgreso()
  }
  /** Si el progreso no se pudo guardar (sin red, servidor caído), se dice y se puede reintentar. */
  const guardarProgreso = () =>
    guardar(avanzar(aplicarProgreso(mia, sesion, series, aFecha())))
      .then(() => {
        setNoGuardo(null)
        setCurso(cursoNuevo())
      })
      .catch((x: unknown) => setNoGuardo(mensajeDe(x, t('fuerza.no_guardo', 'No pude guardar tu avance.'))))

  if (fin && !fin.hecha) {
    return (
      <PreguntaHecha
        titulo={sesion.nombre}
        volver={volver}
        dice={t('fuerza.pregunta', 'Yo no te puedo ver desde aquí. Anotaste {n} series: ¿hiciste la sesión?', {
          n: series.length,
        })}
        alResponder={(h) => void confirmar(h)}
      />
    )
  }
  if (fin && noGuardo) {
    return (
      <Pagina titulo={sesion.nombre} alVolver={volver}>
        <Aviso tipo="error" texto={noGuardo} />
        <Texto>
          {t(
            'fuerza.reintentar_txt',
            'Tu entreno quedó anotado en este equipo, pero el avance del programa no se guardó.',
          )}
        </Texto>
        <Boton
          texto={t('comun.reintentar', 'Reintentar')}
          clase="principal"
          alto={60}
          alTocar={() => void guardarProgreso()}
        />
      </Pagina>
    )
  }
  if (fin) {
    const guardada = fin.hecha !== 'no' && series.length > 0
    return (
      <FinDeEntreno
        titulo={sesion.nombre}
        volver={volver}
        guardada={guardada}
        dice={
          guardada
            ? t('fuerza.bien', '¡Bien hecho! {m} min y unas ≈{k} kcal. La próxima te digo si subir.', {
                m: Math.round(fin.segundos / 60),
                k: fin.kcal,
              })
            : t('rutinas.no_hecha', 'Sin problema, no la guardo. Otro día la hacemos juntos.')
        }
        alSalir={() => ir('planes/fuerza')}
      />
    )
  }
  if (!actual) return null

  const e = actual.ejercicio
  const porTiempo = e.tipo === 'tiempo'
  const ultimaVez = mia.ultimas?.[e.id]
  const hecha = () => {
    const nuevas = [
      ...series,
      { ejercicioId: e.id, ...(porTiempo ? { segundos: reps } : { reps }), ...(kg ? { kg } : {}) },
    ]
    if (serie < actual.series) {
      setCurso({ ...curso, series: nuevas, serie: serie + 1 })
      setDescanso(actual.descanso)
      decir(`Descansa ${actual.descanso} segundos`)
    } else if (n < sesion.ejercicios.length - 1) {
      setCurso({ ...curso, series: nuevas, n: n + 1, serie: 1 })
      setDescanso(Math.min(actual.descanso, 90))
    } else {
      setCurso({ ...curso, series: nuevas })
      terminar()
    }
  }
  const cambiarPor = (otro: Ejercicio) => {
    const ejercicios = sesion.ejercicios.map((x, i) => (i === n ? { ...x, ejercicio: otro } : x))
    setSesion({ ...sesion, ejercicios })
    void guardar({ ...mia, elegidos: { ...(mia.elegidos ?? {}), [actual.clave]: otro.id } }).catch(() => undefined)
  }

  return (
    <Pagina titulo={sesion.nombre} alVolver={{ texto: t('comun.salir', 'Salir'), ir: () => ir('planes/fuerza') }}>
      <Texto tam="nota" color={c.tinta2}>
        {t('fuerza.ejercicio_n', 'Ejercicio {a} de {b} · serie {s} de {t}', {
          a: n + 1,
          b: sesion.ejercicios.length,
          s: serie,
          t: actual.series,
        })}
      </Texto>
      {retomada && (
        <Texto tam="nota" color={c.accion}>
          {t('fuerza.retomada', 'Seguimos donde ibas: {n} series ya anotadas.', { n: series.length })}
        </Texto>
      )}
      <Gesto ejercicio={e} />
      <Texto tam="titulo" peso="cifra">
        {e.nombre}
      </Texto>
      <Texto tam="texto">
        {`${dosisDe(actual)} · ${t('fuerza.reserva_n', 'deja {r} en reserva', { r: actual.rir })} · ${t('fuerza.descanso', 'descanso {s} s', { s: actual.descanso })}`}
      </Texto>
      {ultimaVez?.nota && (
        <Texto tam="nota" color={c.tinta2}>{`${t('fuerza.la_ultima', 'Para hoy')}: ${ultimaVez.nota}`}</Texto>
      )}
      {descanso > 0 ? (
        <Panel destacado>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Mascota pose="descansa" tam={88} />
            <View style={{ flex: 1 }}>
              <Texto tam="destacado" peso="fuerte">
                {t('fuerza.descansa', 'Descansa')}
              </Texto>
              <Texto tam="cifraXL" peso="cifra">
                {String(Math.ceil(descanso))}
              </Texto>
            </View>
          </View>
          <Boton texto={t('fuerza.ya', 'Ya puedo seguir')} alTocar={() => setDescanso(0)} />
        </Panel>
      ) : (
        <Panel destacado>
          <Contador
            rotulo={porTiempo ? t('fuerza.segundos', 'Segundos') : t('fuerza.repeticiones', 'Repeticiones')}
            valor={reps}
            unidad=""
            min={0}
            max={porTiempo ? 300 : 100}
            paso={porTiempo ? 5 : 1}
            alCambiar={setReps}
          />
          <Contador
            rotulo={t('fuerza.peso_extra', 'Peso extra')}
            valor={kg}
            unidad="kg"
            min={0}
            max={400}
            paso={kg < 10 ? 0.5 : 2.5}
            alCambiar={setKg}
          />
          <Boton texto={t('fuerza.serie_hecha', 'Serie hecha')} clase="principal" alto={64} alTocar={hecha} />
        </Panel>
      )}
      <FichaTecnica ejercicio={e} abierta={mia.hechas < 3} />
      {actual.alternativas.length > 0 && (
        <Acordeon
          titulo={t('fuerza.cambiar', 'Cambiar este ejercicio')}
          resumen={`${actual.alternativas.length} opciones`}
        >
          {actual.alternativas.slice(0, 6).map((a) => (
            <Pressable
              key={a.id}
              onPress={() => cambiarPor(a)}
              accessibilityRole="button"
              accessibilityLabel={t('fuerza.cambiar_por', 'Cambiar por {n}', { n: a.nombre })}
              style={{ flexDirection: 'row', gap: 12, alignItems: 'center', minHeight: 56 }}
            >
              <Miniatura ejercicio={a} />
              <Texto style={{ flex: 1 }}>{a.nombre}</Texto>
            </Pressable>
          ))}
        </Acordeon>
      )}
      <Boton texto={t('fuerza.terminar', 'Terminar sesión')} clase="plano" alTocar={terminar} />
    </Pagina>
  )
}

/* ------------------------------------------------------------------ Rutas */

/** planes/fuerza · planes/fuerza-programa-<id> · planes/fuerza-sesion */
export const PantallaFuerza: React.FC<Comun & { id?: string }> = ({ id, ...p }) => {
  if (id?.startsWith('fuerza-programa-')) {
    const prog = id.slice('fuerza-programa-'.length)
    return <DetallePrograma id={prog} ir={p.ir} key={prog} />
  }
  if (id === 'fuerza-sesion') return <SesionGuiada {...p} />
  return <InicioFuerza {...p} />
}
