import React, { useEffect, useMemo, useState } from 'react'

import { Linking, View } from 'react-native'

import { hayBluetooth } from '@cinta'
import { Acordeon } from '@componentes/Acordeon'
import { Aparecer } from '@componentes/Aparecer'
import { TipoArte, grupoDePlan } from '@componentes/Arte'
import { Boton } from '@componentes/Boton'
import { Chips } from '@componentes/Chips'
import { FilaEntreno } from '@componentes/FilaEntreno'
import { Aviso, Barra, Opciones, Pagina, Panel } from '@componentes/Panel'
import { Portada } from '@componentes/Portada'
import { FilaConArte, Pastillas, Tarjeta } from '@componentes/Tarjeta'
import { Texto } from '@componentes/Texto'
import { conConsejos } from '@config'
import { useCuenta } from '@contextos/Cuenta'
import { T, useT } from '@contextos/Idioma'
import { guardarImportado, leerImportados, quitarImportado } from '@logica/almacen'
import { LIMITES_VISTA, PERSONA_MEDIA, sueltasDe } from '@logica/entrenos'
import { aFecha } from '@logica/formato'
import { importarEntreno } from '@logica/importar'
import { empezarPlan, perfilDeEntreno, sesionQueToca } from '@logica/miPlan'
import { limitesDeUso, propuestaDe, topeDeSalud } from '@logica/propuesta'
import { Entreno, aplanar, duracionDe } from '@sesion'
import { useColores } from '@tema'
import { elegirArchivo } from '@utils/dispositivo'

import {
  IdPlan,
  NIVELES,
  NivelPlan,
  Objetivo,
  PLANES,
  Plan,
  TipoPlan,
  TipoSuelta,
  bloqueoDe,
  evaluarCribado,
  planDe,
  ritmosIniciales,
  sesionDelPlan,
  sesionesDeLaSemana,
  sugerirPlanes,
} from '../planes'
import { PantallaFuerza, TarjetaFuerza } from './Fuerza'
import { ListaRutinas } from './Rutina'
import { ListaSeries, PantallaSerie } from './Series'
import type { Comun } from './comun'

/** Minutos. Recortar menos que esto no se nota. */
const RECORTE_VISIBLE = 5

const tipoDePlan = (p: Plan): TipoArte => grupoDePlan(p)

const evidenciaDe = (t: T, { evidencia }: Plan): string =>
  ({
    alta: t('evidencia.alta', 'Evidencia alta'),
    media: t('evidencia.media', 'Evidencia media'),
    baja: t('evidencia.baja', 'Evidencia baja'),
  })[evidencia]

const NOMBRE_NIVEL: Record<NivelPlan, string> = {
  principiante: 'Principiante',
  intermedio: 'Intermedio',
  avanzado: 'Avanzado',
}

const Detalle: React.FC<Comun & { id: IdPlan }> = ({ id, entrenando: e, ajustes, ir }) => {
  const { perfil, guardarPlan } = useCuenta()
  const c = useColores()
  const t = useT()
  const plan = planDe(id)
  const enCurso = perfil?.plan && !perfil.plan.terminado ? perfil.plan : null
  const actual = enCurso?.id === id ? enCurso : null
  const [semana, setSemana] = useState(actual?.semana ?? 1)
  const [nivel, setNivel] = useState<NivelPlan>(actual?.nivel ?? plan.niveles[0])
  const persona = useMemo(() => (perfil ? perfilDeEntreno(perfil) : PERSONA_MEDIA), [perfil])
  const cribado = perfil ? evaluarCribado(perfil.entreno.cribado) : null
  const bloqueo = cribado ? bloqueoDe(plan, { cribado, edad: persona.edad, embarazo: persona.embarazo }) : null
  const faltan = bloqueo ? [bloqueo] : []
  const limites = limitesDeUso(ajustes, e.cinta?.limites)
  const sesiones = sesionesDeLaSemana(id, nivel, semana, persona.diasPorSemana)
  const detalle = plan.porNivel[nivel]!
  const puede = !e.conectando && (!!e.cinta || hayBluetooth()) && (!!actual || !faltan.length)
  const sesionDe = (n: number) =>
    sesionDelPlan(id, nivel, semana, n, persona, limites, {
      maxMinutos: perfil ? persona.minutosPorSesion : undefined,
      topeZona: perfil ? topeDeSalud(perfil) : undefined,
    })
  return (
    <Pagina titulo={plan.nombre} alVolver={{ texto: t('menu.planes', 'Planes'), ir: () => ir('planes') }}>
      <Panel destacado>
        <Texto peso="fuerte">{plan.resumen}</Texto>
        <Pastillas
          datos={[
            t('planes.semanas', '{n} semanas', { n: plan.semanas }),
            t('planes.dias_sem', '{n} días/sem', { n: detalle.sesionesPorSemana }),
            evidenciaDe(t, plan),
          ]}
        />
        {detalle.requisito && (
          <Texto tam={15} color={c.tinta2}>
            {detalle.requisito.texto}
          </Texto>
        )}
        {perfil && detalle.minutos[1] - persona.minutosPorSesion > RECORTE_VISIBLE && (
          <Texto tam={15} color={c.tinta2}>
            {t('planes.recorte', 'Tiene sesiones de hasta {a} min. Las recortamos a tus {b} min, y avanzarás menos.', {
              a: detalle.minutos[1],
              b: persona.minutosPorSesion,
            })}
          </Texto>
        )}
        {plan.aviso && (
          <Texto tam={15} color={c.aviso}>
            {plan.aviso}
          </Texto>
        )}
        {!actual && faltan.length > 0 && (
          <>
            <Aviso texto={faltan.join('; ')} />
            <Boton texto={t('planes.datos', 'Revisar mis datos')} clase="plano" alTocar={() => ir('perfil/datos')} />
          </>
        )}
        {!actual && perfil && !faltan.length && (
          <>
            {enCurso && (
              <Texto tam={15} color={c.tinta2}>
                {t('planes.cambia', 'Reemplaza a «{plan}» y empieza en la semana 1. Tus entrenos se conservan.', {
                  plan: planDe(enCurso.id).nombre,
                })}
              </Texto>
            )}
            <Boton
              texto={t('hoy.seguir_plan', 'Seguir este plan')}
              clase="principal"
              alto={60}
              alTocar={() => void guardarPlan(empezarPlan(id, nivel, aFecha())).then(() => ir('planes'))}
            />
          </>
        )}
      </Panel>
      {plan.niveles.length > 1 && (
        <Chips
          rotulo={t('planes.nivel', 'Nivel')}
          valor={nivel}
          opciones={plan.niveles.map((n) => [n, t(`nivel_plan.${n}`, NOMBRE_NIVEL[n])] as const)}
          alElegir={setNivel}
        />
      )}
      <Chips
        rotulo={t('planes.semana', 'Semana')}
        valor={semana}
        opciones={Array.from(
          { length: plan.semanas },
          (_, n) => [n + 1, actual?.semana === n + 1 ? `${n + 1} ●` : String(n + 1)] as const,
        )}
        alElegir={setSemana}
      />
      <Panel>
        {!perfil && (
          <Texto tam={15} color={c.tinta2}>
            {t('planes.ejemplo', 'Ejemplo para una persona media. Con tus datos se ajusta a ti.')}
          </Texto>
        )}
        {sesiones.map((s, n) => (
          <FilaEntreno
            key={`${s.sesion}-${n}`}
            entreno={sesionDe(s.sesion)}
            limites={e.cinta?.limites}
            topes={ajustes}
            accion={t('hoy.elegir', 'Elegir')}
            inactivo={!puede}
            alTocar={perfil ? () => void e.empezar(sesionDe(s.sesion)) : undefined}
          />
        ))}
      </Panel>
      <Acordeon titulo={t('planes.que_esperar', 'Qué esperar')}>
        <Texto>{plan.queEsperar}</Texto>
        {conConsejos() && (
          <>
            <Texto peso="fuerte">{t('planes.respaldo', 'En qué se basa')}</Texto>
            <Texto>{plan.adaptacion}</Texto>
            {plan.fuentes.map((f) => (
              <Boton key={f.url} texto={f.cita} clase="plano" alTocar={() => void Linking.openURL(f.url)} />
            ))}
            {plan.atribucion && (
              <Texto tam={13} color={c.tinta2}>
                {plan.atribucion}
              </Texto>
            )}
          </>
        )}
      </Acordeon>
      {actual && (
        <Boton
          texto={t('planes.dejar', 'Dejar este plan')}
          clase="plano"
          alTocar={() => void guardarPlan(null).then(() => ir('planes'))}
        />
      )}
    </Pagina>
  )
}

const NOMBRE_OBJETIVO_CINTA: Record<Objetivo, string> = {
  peso: 'Bajar de peso',
  salud: 'Salud',
  glucosa: 'Azúcar en sangre',
  vo2: 'Más capacidad',
  mantener: 'Mantener el peso',
  empezar_a_correr: 'Empezar a correr',
  cinco_k: '5 km',
  diez_k: '10 km',
  media: 'Media maratón',
}
const NOMBRE_NIVEL_CINTA: Record<NivelPlan, string> = {
  principiante: 'Principiante',
  intermedio: 'Intermedio',
  avanzado: 'Avanzado',
}

/** Como FitShow: la persona filtra por objetivo, nivel y tipo, y elige. "Recomendado" solo si la evidencia lo respalda. */
const Catalogo: React.FC<Comun> = ({ ir }) => {
  const { perfil } = useCuenta()
  const c = useColores()
  const t = useT()
  const [objetivo, setObjetivo] = useState<Objetivo | 'todos'>('todos')
  const [nivel, setNivel] = useState<NivelPlan | 'todos'>('todos')
  const [tipo, setTipo] = useState<TipoPlan | 'todos'>('todos')
  const { fichas, porque } = useMemo(() => {
    const persona = perfil ? perfilDeEntreno(perfil) : null
    const r = sugerirPlanes({
      sexo: persona?.sexo ?? 'X',
      objetivo: objetivo === 'todos' ? undefined : objetivo,
      nivel: nivel === 'todos' ? undefined : nivel,
      tipo: tipo === 'todos' ? undefined : tipo,
      cribado: perfil ? evaluarCribado(perfil.entreno.cribado) : null,
      edad: persona?.edad,
      embarazo: persona?.embarazo,
    })
    return {
      fichas: r.sugerencias.map((x) => ({
        plan: x.plan,
        faltan: x.bloqueo ? [x.bloqueo] : [],
        /* Sin objetivo elegido no hay a quién recomendar nada: la persona explora. */
        recomendado: objetivo !== 'todos' && x.recomendado,
        motivo: objetivo !== 'todos' && x.recomendado ? x.porque[0] : undefined,
      })),
      porque: objetivo !== 'todos' && !r.recomendado ? r.porque : null,
    }
  }, [perfil, objetivo, nivel, tipo])
  const enCurso = perfil?.plan && !perfil.plan.terminado ? perfil.plan.id : null
  const visibles = fichas.filter(({ plan }) => plan.id !== enCurso)
  const todos = ['todos', t('planes.todos', 'Todos')] as const
  return (
    <Panel>
      <Chips
        rotulo={t('planes.objetivo', 'Objetivo')}
        valor={objetivo}
        opciones={[
          todos,
          ...(Object.keys(NOMBRE_OBJETIVO_CINTA) as Objetivo[]).map((o) => [o, NOMBRE_OBJETIVO_CINTA[o]] as const),
        ]}
        alElegir={setObjetivo}
      />
      <Chips
        rotulo={t('planes.nivel', 'Nivel')}
        valor={nivel}
        opciones={[todos, ...NIVELES.map((n) => [n, NOMBRE_NIVEL_CINTA[n]] as const)]}
        alElegir={setNivel}
      />
      <Chips
        rotulo={t('planes.tipo', 'Tipo')}
        valor={tipo}
        opciones={[todos, ['caminar', t('planes.caminar', 'Caminar')], ['correr', t('planes.correr', 'Correr')]]}
        alElegir={setTipo}
      />
      {porque && (
        <Texto tam={15} color={c.tinta2}>
          {porque}
        </Texto>
      )}
      {!visibles.length && <Texto>{t('planes.ninguno', 'Ningún plan cumple esos filtros.')}</Texto>}
      {visibles.map(({ plan, faltan, recomendado, motivo }) => {
        const detalle = recomendado
          ? t('planes.recomendado', 'Recomendado')
          : t('planes.semanas', '{n} semanas', { n: plan.semanas })
        const datos = [
          evidenciaDe(t, plan),
          t('planes.dias_sem', '{n} días/sem', { n: plan.sesionesPorSemana[0] }),
          t('planes.hasta_min', 'hasta {n} min', { n: plan.minutos[1] }),
        ]
        return (
          <View key={plan.id} style={{ gap: 6 }}>
            {recomendado ? (
              <Tarjeta
                tipo={tipoDePlan(plan)}
                alto={190}
                pose={plan.tipo === 'correr' ? 'corre' : 'hola'}
                marca={detalle}
                titulo={plan.nombre}
                sub={plan.resumen}
                datos={datos}
                etiqueta={`${plan.nombre}: ${detalle}`}
                alTocar={() => ir(`planes/${plan.id}`)}
              />
            ) : (
              <FilaConArte
                tipo={tipoDePlan(plan)}
                titulo={plan.nombre}
                sub={`${detalle} · ${datos.join(' · ')}`}
                etiqueta={`${plan.nombre}: ${detalle}`}
                alTocar={() => ir(`planes/${plan.id}`)}
              />
            )}
            {motivo && (
              <Texto tam={14} color={c.tinta2}>
                {motivo}
              </Texto>
            )}
            {faltan.length > 0 && (
              <Texto tam={15} color={c.aviso}>
                {faltan.join('; ')}
              </Texto>
            )}
          </View>
        )
      })}
    </Panel>
  )
}

const Sueltos: React.FC<Comun> = ({ entrenando: e, ajustes }) => {
  const { perfil } = useCuenta()
  const c = useColores()
  const t = useT()
  const [tipo, setTipo] = useState<TipoSuelta>('cortas')
  const [importados, setImportados] = useState<Entreno[]>([])
  const [error, setError] = useState<string | null>(null)
  useEffect(() => void leerImportados().then(setImportados), [])
  const cinta = e.cinta?.limites
  const sueltas = useMemo(() => sueltasDe(perfil, ajustes, cinta), [perfil, ajustes, cinta])

  const importar = async () => {
    setError(null)
    try {
      const archivo = await elegirArchivo('.zwo,.xml,.json')
      if (!archivo) return
      const umbral = ritmosIniciales(perfil ? perfilDeEntreno(perfil) : PERSONA_MEDIA).cincoK ?? 8
      setImportados(await guardarImportado(importarEntreno(archivo.nombre, archivo.texto, umbral)))
    } catch (x) {
      setError(x instanceof Error ? x.message : 'No pudimos leer ese archivo')
    }
  }
  const puede = !e.conectando && (!!e.cinta || hayBluetooth())
  const fila = (x: Entreno, alQuitar?: () => void) => (
    <FilaEntreno
      key={x.id}
      entreno={x}
      limites={cinta}
      topes={ajustes}
      accion={t('hoy.elegir', 'Elegir')}
      inactivo={!puede}
      alTocar={() => void e.empezar(x)}
      alQuitar={alQuitar}
    />
  )
  const nombres: [TipoSuelta, string][] = [
    ['cortas', t('sueltas.cortas', 'Cortas')],
    ['suaves', t('sueltas.suaves', 'Suaves')],
    ['cuestas', t('sueltas.cuestas', 'Cuestas')],
    ['ritmo', t('sueltas.ritmo', 'Cambios de ritmo')],
    ['correr', t('planes.correr', 'Correr')],
  ]
  const tipos = nombres.filter(([x]) => sueltas.some((s) => s.tipo === x))
  return (
    <>
      <Panel titulo={t('planes.sueltos', 'Entrenos sueltos')}>
        {tipos.length > 0 && <Opciones valor={tipo} opciones={tipos} alElegir={setTipo} />}
        {sueltas.filter((x) => x.tipo === tipo).map((x) => fila(x.entreno))}
        {conConsejos() && tipos.length < nombres.length && (
          <Texto tam={15} color={c.tinta2}>
            {t('sueltas.faltan', 'Hay más según tus datos: si corres y cuánto te mueves.')}
          </Texto>
        )}
      </Panel>
      {importados.length > 0 && (
        <Panel titulo={t('planes.tuyos', 'Los que traes tú')}>
          {importados.map((x) => fila(x, () => void quitarImportado(x.id).then(setImportados)))}
        </Panel>
      )}
      <Boton texto={t('planes.importar', 'Importar de Zwift o QZ')} clase="plano" alTocar={() => void importar()} />
      <Aviso texto={error} />
    </>
  )
}

type Seccion = 'planes' | 'series' | 'fuerza' | 'casa' | 'sueltos'

/* Al volver de un plan o una serie, Planes sigue en la misma pestaña. Solo en memoria, mientras la app está abierta. */
let recordada: Seccion = 'planes'
export const olvidarSeccion = () => {
  recordada = 'planes'
}

/** Como FitShow: si ya sigues un plan, lo primero es tu sesión de hoy, no el catálogo. */
const TuPlan: React.FC<Comun> = ({ entrenando: e, ajustes, ir }) => {
  const { perfil } = useCuenta()
  const t = useT()
  if (!perfil?.plan || perfil.plan.terminado) return null
  const mi = perfil.plan
  const plan = planDe(mi.id)
  const persona = perfilDeEntreno(perfil)
  const semana = sesionesDeLaSemana(mi.id, mi.nivel, mi.semana, persona.diasPorSemana).filter((x) => !x.opcional)
  const hechasSemana = semana.filter((x) => mi.hechas.some((h) => h.sesion === x.sesion)).length
  const x = propuestaDe(perfil, ajustes, e.cinta?.limites, aFecha())
  const puede = !e.conectando && (!!e.cinta || hayBluetooth())
  const toca = sesionQueToca(mi, persona.diasPorSemana)
  const sesionN = Math.min(semana.length, hechasSemana + 1)
  return (
    <View style={{ gap: 10 }}>
      <Portada
        grupo={grupoDePlan(plan)}
        semilla={`${plan.id}-${mi.semana}-${toca ?? 0}`}
        encima={t('planes.tu_plan_semana', '{plan} · semana {s} de {n}', {
          plan: plan.nombre,
          s: mi.semana,
          n: plan.semanas,
        })}
        titulo={
          x.tipo === 'sesion'
            ? t('planes.sesion_n', 'Sesión {h} de {m}', { h: sesionN, m: semana.length })
            : t('planes.semana_ok', 'Semana cumplida')
        }
        sub={
          x.tipo === 'sesion'
            ? `${x.sesion.name} · ${Math.round(duracionDe(aplanar(x.sesion, e.cinta?.limites ?? LIMITES_VISTA, ajustes).tramos) / 60)} min`
            : t('planes.semana_lista', 'Semana cumplida. La siguiente empieza el lunes.')
        }
        boton={
          x.tipo !== 'sesion'
            ? undefined
            : e.conectando
              ? t('cinta.conectando', 'Conectando…')
              : t('planes.empezar_sesion', 'Empezar sesión {n}', { n: toca ?? 1 })
        }
        inactivo={!puede}
        alTocar={x.tipo === 'sesion' ? () => void e.empezar(x.sesion) : undefined}
      >
        <Barra
          parte={(mi.semana - 1 + hechasSemana / Math.max(1, semana.length)) / plan.semanas}
          descripcion={t('planes.avance', 'Avance del plan')}
        />
      </Portada>
      <Boton texto={t('planes.ver_plan', 'Ver el plan completo')} clase="plano" alTocar={() => ir(`planes/${mi.id}`)} />
    </View>
  )
}

export const Planes: React.FC<Comun & { id?: string }> = (p) => {
  const { id, ir } = p
  const { perfil } = useCuenta()
  const t = useT()
  const miPlan = !!perfil?.plan && !perfil.plan.terminado
  const [seccion, ponerSeccion] = useState<Seccion>(recordada)
  const setSeccion = (x: Seccion) => {
    recordada = x
    ponerSeccion(x)
  }
  const elegido = PLANES.find((x) => x.id === id)
  if (elegido) return <Detalle {...p} id={elegido.id} key={elegido.id} />
  if (id?.startsWith('serie-')) return <PantallaSerie {...p} id={id.slice(6)} />
  if (id === 'fuerza' || id?.startsWith('fuerza-')) return <PantallaFuerza {...p} id={id} />
  const trota = !!perfil && perfilDeEntreno(perfil).correPermitido
  const secciones: [Seccion, string][] = [
    ['planes', miPlan ? t('planes.otros_planes', 'Otros planes') : t('menu.planes', 'Planes')],
    ['series', t('planes.series', 'Series')],
    ['fuerza', t('planes.fuerza', 'Fuerza')],
    ['casa', t('planes.casa', 'En casa')],
    ['sueltos', t('planes.sueltos_corto', 'Sueltos')],
  ]
  return (
    <Pagina titulo={t('menu.planes', 'Planes')}>
      {miPlan && <TuPlan {...p} />}
      <Chips
        rotulo={miPlan ? t('planes.explorar', 'Explorar') : undefined}
        valor={seccion}
        opciones={secciones}
        alElegir={setSeccion}
      />
      <Aparecer key={seccion} desde={10} dura={240} style={{ gap: 16 }}>
        {seccion === 'planes' && <Catalogo {...p} />}
        {seccion === 'series' && <ListaSeries ir={ir} trota={trota} />}
        {seccion === 'fuerza' && <TarjetaFuerza ir={ir} />}
        {seccion === 'casa' && <ListaRutinas ir={ir} pesoKg={p.ajustes.pesoKg} />}
        {seccion === 'sueltos' && <Sueltos {...p} />}
      </Aparecer>
    </Pagina>
  )
}
