import React, { useCallback, useEffect, useMemo, useState } from 'react'

import { View } from 'react-native'

import { Acordeon } from '@componentes/Acordeon'
import { Aparecer } from '@componentes/Aparecer'
import { TipoArte, grupoDePlan } from '@componentes/Arte'
import { Boton } from '@componentes/Boton'
import { Chips } from '@componentes/Chips'
import { Confirmar } from '@componentes/Confirmar'
import { Enlace } from '@componentes/Enlace'
import { FilaEntreno } from '@componentes/FilaEntreno'
import { Filtros, GrupoFiltro, TODOS, Valores } from '@componentes/Filtros'
import { Aviso, Barra, Opciones, Pagina, Panel } from '@componentes/Panel'
import { Pestanas } from '@componentes/Pestanas'
import { Portada } from '@componentes/Portada'
import { FilaConArte, Pastillas, Tarjeta } from '@componentes/Tarjeta'
import { Texto } from '@componentes/Texto'
import { Vacio } from '@componentes/Vacio'
import { conConsejos } from '@config'
import { useCuenta } from '@contextos/Cuenta'
import { T, useT } from '@contextos/Idioma'
import { useAccion } from '@hooks/useAccion'
import { puedeEmpezar } from '@hooks/usePuedeEmpezar'
import { guardarImportado, leerImportados, quitarImportado } from '@logica/almacen'
import { LIMITES_VISTA, PERSONA_MEDIA, sueltasDe } from '@logica/entrenos'
import { aFecha } from '@logica/formato'
import { importarEntreno } from '@logica/importar'
import { empezarPlan, perfilDeEntreno, sesionQueToca, sesionRetocada } from '@logica/miPlan'
import { limitesDeUso, propuestaDe, topeDeSalud } from '@logica/propuesta'
import { olvidarTodo, useRecordado } from '@logica/recordar'
import { Entreno, aplanar, duracionDe } from '@sesion'
import { useColores } from '@tema'
import { elegirArchivo } from '@utils/dispositivo'
import { mensajeDe } from '@utils/errores'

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
import { PantallaPruebas, SeccionPreparacion } from './Preparacion'
import { ListaRutinas } from './Rutina'
import { ListaSeries, PantallaSerie } from './Series'
import { SesionPlan, rutaSesion } from './SesionPlan'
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
  const { hacer, ocupado, falla } = useAccion()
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
  const puede = puedeEmpezar(e) && (!!actual || !faltan.length)
  const tope = {
    maxMinutos: perfil ? persona.minutosPorSesion : undefined,
    topeZona: perfil ? topeDeSalud(perfil) : undefined,
  }
  /* Si es su plan, con sus cambios a mano. */
  const sesionDe = (n: number) =>
    actual && actual.nivel === nivel
      ? sesionRetocada(actual, semana, n, persona, limites, tope)
      : sesionDelPlan(id, nivel, semana, n, persona, limites, tope)
  const seguir = () =>
    void hacer(
      () => guardarPlan(empezarPlan(id, nivel, aFecha())),
      () => ir('planes'),
    )
  return (
    <Pagina titulo={plan.nombre} alVolver={{ texto: t('menu.planes', 'Planes'), ir: () => ir('planes') }}>
      <Aviso tipo="error" texto={falla} />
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
          <Texto tam="nota" color={c.tinta2}>
            {detalle.requisito.texto}
          </Texto>
        )}
        {perfil && detalle.minutos[1] - persona.minutosPorSesion > RECORTE_VISIBLE && (
          <Texto tam="nota" color={c.tinta2}>
            {t('planes.recorte', 'Tiene sesiones de hasta {a} min. Las recortamos a tus {b} min, y avanzarás menos.', {
              a: detalle.minutos[1],
              b: persona.minutosPorSesion,
            })}
          </Texto>
        )}
        {plan.aviso && (
          <Texto tam="nota" color={c.aviso}>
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
              <Texto tam="nota" color={c.tinta2}>
                {t('planes.cambia', 'Reemplaza a «{plan}» y empieza en la semana 1. Tus entrenos se conservan.', {
                  plan: planDe(enCurso.id).nombre,
                })}
              </Texto>
            )}
            {enCurso ? (
              <Confirmar
                texto={t('hoy.seguir_plan', 'Seguir este plan')}
                clase="principal"
                alto={60}
                pregunta={t('planes.cambiar_seguro', 'Dejas «{plan}» y empiezas este desde la semana 1.', {
                  plan: planDe(enCurso.id).nombre,
                })}
                confirmar={t('planes.si_cambiar', 'Sí, cambiar de plan')}
                inactivo={ocupado}
                alConfirmar={seguir}
              />
            ) : (
              <Boton
                texto={t('hoy.seguir_plan', 'Seguir este plan')}
                clase="principal"
                alto={60}
                inactivo={ocupado}
                alTocar={seguir}
              />
            )}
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
          <Texto tam="nota" color={c.tinta2}>
            {t('planes.ejemplo', 'Ejemplo para una persona media. Con tus datos se ajusta a ti.')}
          </Texto>
        )}
        {sesiones.map((s, n) => (
          <FilaEntreno
            key={`${s.sesion}-${n}`}
            entreno={sesionDe(s.sesion)}
            limites={e.cinta?.limites}
            topes={ajustes}
            accion={t('hoy.empezar_este', 'Empezar')}
            inactivo={!puede}
            alTocar={perfil ? () => void e.empezar(sesionDe(s.sesion)) : undefined}
            alVer={() => ir(rutaSesion(id, nivel, semana, s.sesion))}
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
              <Enlace key={f.url} texto={f.cita} url={f.url} />
            ))}
            {plan.atribucion && (
              <Texto tam="mini" color={c.tinta2}>
                {plan.atribucion}
              </Texto>
            )}
          </>
        )}
      </Acordeon>
      {actual && (
        <Confirmar
          texto={t('planes.dejar', 'Dejar este plan')}
          pregunta={t(
            'planes.dejar_seguro',
            'Dejas de seguirlo y pierdes la semana en la que vas. Tus entrenos hechos se conservan.',
          )}
          confirmar={t('planes.si_dejar', 'Sí, dejar el plan')}
          inactivo={ocupado}
          alConfirmar={() =>
            void hacer(
              () => guardarPlan(null),
              () => ir('planes'),
            )
          }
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
/** Como FitShow: la persona filtra por objetivo, nivel y tipo, y elige. "Recomendado" solo si la evidencia lo respalda.
 * Los filtros van en una hoja (como Airbnb) y se recuerdan al entrar a un plan y volver. */
const Catalogo: React.FC<Comun> = ({ ir }) => {
  const { perfil } = useCuenta()
  const c = useColores()
  const t = useT()
  const [valores, setValores] = useRecordado<Valores>('planes.cinta.filtros', {
    objetivo: TODOS,
    nivel: TODOS,
    tipo: TODOS,
  })
  const sugerir = useCallback(
    (v: Valores) => {
      const persona = perfil ? perfilDeEntreno(perfil) : null
      return sugerirPlanes({
        sexo: persona?.sexo ?? 'X',
        objetivo: v.objetivo === TODOS ? undefined : (v.objetivo as Objetivo),
        nivel: v.nivel === TODOS ? undefined : (v.nivel as NivelPlan),
        tipo: v.tipo === TODOS ? undefined : (v.tipo as TipoPlan),
        cribado: perfil ? evaluarCribado(perfil.entreno.cribado) : null,
        edad: persona?.edad,
        embarazo: persona?.embarazo,
      })
    },
    [perfil],
  )
  const enCurso = perfil?.plan && !perfil.plan.terminado ? perfil.plan.id : null
  const conObjetivo = valores.objetivo !== TODOS
  const { fichas, porque } = useMemo(() => {
    const r = sugerir(valores)
    return {
      fichas: r.sugerencias.map((x) => ({
        plan: x.plan,
        faltan: x.bloqueo ? [x.bloqueo] : [],
        /* Sin objetivo elegido no hay a quién recomendar nada: la persona explora. */
        recomendado: conObjetivo && x.recomendado,
        motivo: conObjetivo && x.recomendado ? x.porque[0] : undefined,
      })),
      porque: conObjetivo && !r.recomendado ? r.porque : null,
    }
  }, [sugerir, valores, conObjetivo])
  const visibles = fichas.filter(({ plan }) => plan.id !== enCurso)
  const todos = [TODOS, t('planes.todos', 'Todos')] as const
  const grupos: GrupoFiltro[] = [
    {
      clave: 'objetivo',
      rotulo: t('planes.objetivo', 'Objetivo'),
      opciones: [
        todos,
        ...(Object.keys(NOMBRE_OBJETIVO_CINTA) as Objetivo[]).map((o) => [o, NOMBRE_OBJETIVO_CINTA[o]] as const),
      ],
    },
    {
      clave: 'nivel',
      rotulo: t('planes.nivel', 'Nivel'),
      opciones: [todos, ...NIVELES.map((n) => [n, NOMBRE_NIVEL[n]] as const)],
    },
    {
      clave: 'tipo',
      rotulo: t('planes.tipo', 'Tipo'),
      opciones: [todos, ['caminar', t('planes.caminar', 'Caminar')], ['correr', t('planes.correr', 'Correr')]],
    },
  ]
  return (
    <Panel>
      <Filtros
        grupos={grupos}
        valores={valores}
        alCambiar={setValores}
        contar={(v) => sugerir(v).sugerencias.filter((x) => x.plan.id !== enCurso).length}
        nombre={[t('planes.plan', 'plan'), t('planes.planes', 'planes')]}
      />
      <Texto tam="nota" color={c.tinta2}>
        {t('planes.n_planes', '{n} planes', { n: visibles.length })}
      </Texto>
      {porque && (
        <Texto tam="nota" color={c.tinta2}>
          {porque}
        </Texto>
      )}
      {!visibles.length && (
        <Vacio
          titulo={t('planes.ninguno', 'Ningún plan cumple esos filtros.')}
          accion={{
            texto: t('filtros.quitar_todos', 'Quitar los filtros'),
            alTocar: () => setValores({ objetivo: TODOS, nivel: TODOS, tipo: TODOS }),
          }}
        />
      )}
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
              <Texto tam="nota" color={c.tinta2}>
                {motivo}
              </Texto>
            )}
            {faltan.length > 0 && (
              <Texto tam="nota" color={c.aviso}>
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
      setError(mensajeDe(x, 'No pudimos leer ese archivo'))
    }
  }
  const puede = puedeEmpezar(e)
  const fila = (x: Entreno, alQuitar?: () => void) => (
    <FilaEntreno
      key={x.id}
      entreno={x}
      limites={cinta}
      topes={ajustes}
      accion={t('hoy.empezar_este', 'Empezar')}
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
          <Texto tam="nota" color={c.tinta2}>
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
      <Aviso tipo="error" texto={error} />
    </>
  )
}

/** Disciplinas: cada una con su lista, sin mezclarlas (así lo hacen las apps con varias disciplinas). */
type Disciplina = 'cinta' | 'fuerza' | 'prepa' | 'casa'
/** Dentro de la caminadora: planes de semanas, series sueltas de un día y entrenos sueltos. */
type VistaCinta = 'planes' | 'series' | 'sueltos'

/** Para las pruebas: cada una empieza sin filtros ni pestaña recordada. */
export const olvidarSeccion = olvidarTodo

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
  const puede = puedeEmpezar(e)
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
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        {x.tipo === 'sesion' && toca !== null && (
          <Boton
            texto={t('planes.ver_sesion', 'Ver y ajustar la sesión')}
            clase="plano"
            alTocar={() => ir(rutaSesion(mi.id, mi.nivel, mi.semana, toca))}
          />
        )}
        <Boton
          texto={t('planes.ver_plan', 'Ver el plan completo')}
          clase="plano"
          alTocar={() => ir(`planes/${mi.id}`)}
        />
      </View>
    </View>
  )
}

export const Planes: React.FC<Comun & { id?: string }> = (p) => {
  const { id, ir } = p
  const { perfil } = useCuenta()
  const t = useT()
  const miPlan = !!perfil?.plan && !perfil.plan.terminado
  /* Al volver de un plan o una serie, Planes sigue en la misma pestaña. */
  const [disciplina, setDisciplina] = useRecordado<Disciplina>('planes.disciplina', 'cinta')
  const [vista, setVista] = useRecordado<VistaCinta>('planes.cinta.vista', 'planes')
  const elegido = PLANES.find((x) => x.id === id)
  if (elegido) return <Detalle {...p} id={elegido.id} key={elegido.id} />
  if (id?.startsWith('sesion~')) return <SesionPlan {...p} sub={id} />
  if (id?.startsWith('serie-')) return <PantallaSerie {...p} id={id.slice(6)} />
  if (id === 'pruebas') return <PantallaPruebas ir={ir} />
  if (id === 'fuerza' || id?.startsWith('fuerza-')) return <PantallaFuerza {...p} id={id} />
  const trota = !!perfil && perfilDeEntreno(perfil).correPermitido
  const disciplinas: [Disciplina, string][] = [
    ['cinta', t('planes.cinta', 'Caminadora')],
    ['fuerza', t('planes.fuerza', 'Fuerza')],
    ['prepa', t('planes.prepa', 'Preparación física')],
    ['casa', t('planes.casa', 'En casa')],
  ]
  const vistas: [VistaCinta, string][] = [
    ['planes', miPlan ? t('planes.otros_planes', 'Otros planes') : t('menu.planes', 'Planes')],
    ['series', t('planes.series', 'Series')],
    ['sueltos', t('planes.sueltos_corto', 'Sueltos')],
  ]
  return (
    <Pagina titulo={t('menu.planes', 'Planes')}>
      {miPlan && <TuPlan {...p} />}
      {miPlan && (
        <Texto tam="destacado" peso="fuerte" nivel={2}>
          {t('planes.explorar', 'Explorar')}
        </Texto>
      )}
      <Pestanas valor={disciplina} opciones={disciplinas} alElegir={setDisciplina} />
      <Aparecer key={disciplina} desde={10} dura={240} style={{ gap: 16 }}>
        {disciplina === 'cinta' && <Pestanas nivel={2} valor={vista} opciones={vistas} alElegir={setVista} />}
        {disciplina === 'cinta' && vista === 'planes' && <Catalogo {...p} />}
        {disciplina === 'cinta' && vista === 'series' && <ListaSeries ir={ir} trota={trota} />}
        {disciplina === 'cinta' && vista === 'sueltos' && <Sueltos {...p} />}
        {disciplina === 'fuerza' && <TarjetaFuerza ir={ir} />}
        {disciplina === 'prepa' && <SeccionPreparacion ir={ir} />}
        {disciplina === 'casa' && <ListaRutinas ir={ir} pesoKg={p.ajustes.pesoKg} />}
      </Aparecer>
    </Pagina>
  )
}
