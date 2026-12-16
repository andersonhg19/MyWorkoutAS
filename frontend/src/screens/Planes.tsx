import React, { useEffect, useMemo, useState } from 'react'

import { Linking, View } from 'react-native'

import { hayBluetooth } from '@cinta'
import { Acordeon } from '@componentes/Acordeon'
import { Aparecer } from '@componentes/Aparecer'
import type { TipoArte } from '@componentes/Arte'
import { Boton } from '@componentes/Boton'
import { Chips } from '@componentes/Chips'
import { FilaEntreno } from '@componentes/FilaEntreno'
import { Aviso, Barra, Opciones, Pagina, Panel } from '@componentes/Panel'
import { FilaConArte, Pastillas, Tarjeta } from '@componentes/Tarjeta'
import { Texto } from '@componentes/Texto'
import { conConsejos } from '@config'
import { useCuenta } from '@contextos/Cuenta'
import { T, useT } from '@contextos/Idioma'
import { guardarImportado, leerImportados, quitarImportado } from '@logica/almacen'
import { PERSONA_MEDIA, sueltasDe } from '@logica/entrenos'
import { aFecha } from '@logica/formato'
import { importarEntreno } from '@logica/importar'
import { empezarPlan, perfilDeEntreno, sesionQueToca } from '@logica/miPlan'
import { limitesDeUso, propuestaDe, topeDeSalud } from '@logica/propuesta'
import type { Entreno } from '@sesion'
import { useColores } from '@tema'
import { elegirArchivo } from '@utils/dispositivo'

import {
  IdPlan,
  PLANES,
  Plan,
  TipoSuelta,
  evaluarCribado,
  planDe,
  recomendarPlan,
  requisitosQueFaltan,
  ritmosIniciales,
  sesionDelPlan,
  sesionesDeLaSemana,
} from '../planes'
import { PantallaFuerza, TarjetaFuerza } from './Fuerza'
import { ListaRutinas } from './Rutina'
import { ListaSeries, PantallaSerie } from './Series'
import type { Comun } from './comun'

/** Minutos. Recortar menos que esto no se nota. */
const RECORTE_VISIBLE = 5

/** La portada de cada plan: correr, cuestas o caminar. */
const tipoDePlan = (p: Plan): TipoArte =>
  p.usaCarrera ? 'correr' : /cuesta|montaña|12-3-30/i.test(p.nombre) ? 'cuesta' : 'caminar'

const durezaDe = (t: T, { dureza }: Plan): string =>
  ({
    1: t('dureza.1', 'Muy suave'),
    2: t('dureza.2', 'Suave a medio'),
    3: t('dureza.3', 'Exigente'),
    4: t('dureza.4', 'Muy exigente'),
  })[dureza]

const Detalle: React.FC<Comun & { id: IdPlan }> = ({ id, entrenando: e, ajustes, ir }) => {
  const { perfil, guardarPlan } = useCuenta()
  const c = useColores()
  const t = useT()
  const plan = planDe(id)
  const enCurso = perfil?.plan && !perfil.plan.terminado ? perfil.plan : null
  const actual = enCurso?.id === id ? enCurso : null
  const [semana, setSemana] = useState(actual?.semana ?? 1)
  const persona = useMemo(() => (perfil ? perfilDeEntreno(perfil) : PERSONA_MEDIA), [perfil])
  const cribado = perfil ? evaluarCribado(perfil.entreno.cribado) : null
  const faltan = cribado ? requisitosQueFaltan(id, persona, cribado) : []
  const limites = limitesDeUso(ajustes, e.cinta?.limites)
  const sesiones = sesionesDeLaSemana(id, semana, persona.diasPorSemana)
  const puede = !e.conectando && (!!e.cinta || hayBluetooth()) && (!!actual || !faltan.length)
  const sesionDe = (n: number) =>
    sesionDelPlan(id, semana, n, persona, limites, {
      maxMinutos: perfil ? persona.minutosPorSesion : undefined,
      topeZona: perfil ? topeDeSalud(perfil) : undefined,
    })
  return (
    <Pagina titulo={plan.nombre} alVolver={{ texto: t('menu.planes', 'Planes'), ir: () => ir('planes') }}>
      <Panel destacado>
        <Texto peso="fuerte">{plan.paraQuien}</Texto>
        <Pastillas
          datos={[
            t('planes.semanas', '{n} semanas', { n: plan.semanas }),
            t('planes.dias_sem', '{n} días/sem', { n: plan.sesionesPorSemana }),
            durezaDe(t, plan),
          ]}
        />
        {perfil && plan.minutosMax - persona.minutosPorSesion > RECORTE_VISIBLE && (
          <Texto tam={15} color={c.tinta2}>
            {t('planes.recorte', 'Tiene sesiones de hasta {a} min. Las recortamos a tus {b} min, y avanzarás menos.', {
              a: Math.round(plan.minutosMax),
              b: persona.minutosPorSesion,
            })}
          </Texto>
        )}
        {conConsejos() && plan.requiereRevision && (
          <Texto tam={15} color={c.aviso}>
            {t(
              'planes.revision',
              'Plan exigente: falta que lo revise un profesional del ejercicio. Escucha tu cuerpo.',
            )}
          </Texto>
        )}
        {!actual && faltan.length > 0 && (
          <>
            <Aviso texto={t('planes.falta', 'Para seguirlo te falta: {que}.', { que: faltan.join('; ') })} />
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
              alTocar={() => void guardarPlan(empezarPlan(id, aFecha())).then(() => ir('planes'))}
            />
          </>
        )}
      </Panel>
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
        {sesiones.map((s) => (
          <FilaEntreno
            key={s.sesion}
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
            <Texto>{plan.respaldo}</Texto>
            {plan.url && (
              <Boton
                texto={t('planes.estudio', 'Ver el estudio')}
                clase="plano"
                alTocar={() => void Linking.openURL(plan.url!)}
              />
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

type Filtro = 'mios' | 'caminar' | 'correr' | 'todos'

const Catalogo: React.FC<Comun> = ({ ir }) => {
  const { perfil } = useCuenta()
  const c = useColores()
  const t = useT()
  const [filtro, setFiltro] = useState<Filtro>(perfil ? 'mios' : 'todos')
  const [tiempo, setTiempo] = useState(0)
  const fichas = useMemo(() => {
    if (!perfil) return PLANES.map((plan) => ({ plan, faltan: [] as string[], recomendado: false }))
    const persona = perfilDeEntreno(perfil)
    const cribado = evaluarCribado(perfil.entreno.cribado)
    const { planId } = recomendarPlan(persona, cribado, perfil.plan?.terminado ? perfil.plan.id : undefined)
    return PLANES.map((plan) => ({
      plan,
      faltan: requisitosQueFaltan(plan.id, persona, cribado),
      recomendado: plan.id === planId,
    })).sort((a, b) => Number(b.recomendado) - Number(a.recomendado) || a.plan.dureza - b.plan.dureza)
  }, [perfil])
  const enCurso = perfil?.plan && !perfil.plan.terminado ? perfil.plan.id : null
  const visibles = fichas.filter(
    ({ plan, faltan }) =>
      plan.id !== enCurso &&
      (filtro === 'todos' || (filtro === 'mios' ? !faltan.length : plan.usaCarrera === (filtro === 'correr'))) &&
      (!tiempo || plan.minutosMax <= tiempo),
  )
  const opciones: [Filtro, string][] = [
    ['caminar', t('planes.caminar', 'Caminar')],
    ['correr', t('planes.correr', 'Correr')],
    ['todos', t('planes.todos', 'Todos')],
  ]
  if (perfil) opciones.unshift(['mios', t('planes.mios', 'Para ti')])
  return (
    <Panel>
      <Chips valor={filtro} opciones={opciones} alElegir={setFiltro} />
      <Acordeon
        plano
        titulo={t('planes.tiempo', 'Sesiones de hasta')}
        resumen={tiempo ? `${tiempo} min` : t('planes.da_igual', 'Da igual')}
      >
        <Chips
          valor={tiempo}
          opciones={[
            [0, t('planes.da_igual', 'Da igual')],
            [30, '30 min'],
            [45, '45 min'],
            [60, '60 min'],
          ]}
          alElegir={setTiempo}
        />
      </Acordeon>
      {!visibles.length && <Texto>{t('planes.ninguno', 'Ningún plan cumple esos filtros.')}</Texto>}
      {visibles.map(({ plan, faltan, recomendado }) => {
        const detalle = recomendado
          ? t('planes.recomendado', 'Recomendado')
          : t('planes.semanas', '{n} semanas', { n: plan.semanas })
        const datos = [
          durezaDe(t, plan),
          t('planes.dias_sem', '{n} días/sem', { n: plan.sesionesPorSemana }),
          t('planes.hasta_min', 'hasta {n} min', { n: Math.round(plan.minutosMax) }),
        ]
        return (
          <View key={plan.id} style={{ gap: 6 }}>
            {recomendado ? (
              <Tarjeta
                tipo={tipoDePlan(plan)}
                alto={190}
                pose={plan.usaCarrera ? 'corre' : 'hola'}
                marca={detalle}
                titulo={plan.nombre}
                sub={plan.paraQuien}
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
            {faltan.length > 0 && (
              <Texto tam={15} color={c.aviso}>
                {t('planes.te_falta', 'Te falta: {que}.', { que: faltan.join('; ') })}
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
  const c = useColores()
  const t = useT()
  if (!perfil?.plan || perfil.plan.terminado) return null
  const mi = perfil.plan
  const plan = planDe(mi.id)
  const persona = perfilDeEntreno(perfil)
  const semana = sesionesDeLaSemana(mi.id, mi.semana, persona.diasPorSemana).filter((x) => !x.opcional)
  const hechasSemana = semana.filter((x) => mi.hechas.some((h) => h.sesion === x.sesion)).length
  const x = propuestaDe(perfil, ajustes, e.cinta?.limites, aFecha())
  const puede = !e.conectando && (!!e.cinta || hayBluetooth())
  const toca = sesionQueToca(mi, persona.diasPorSemana)
  return (
    <Panel destacado>
      <Texto tam={13} peso="fuerte" color={c.tinta2} style={{ letterSpacing: 1, textTransform: 'uppercase' }}>
        {t('planes.tu_plan', 'Tu plan')}
      </Texto>
      <Texto tam={28} peso="cifra" style={{ textTransform: 'uppercase', lineHeight: 30 }}>
        {plan.nombre}
      </Texto>
      <Texto color={c.tinta2}>
        {t('planes.vas', 'Semana {s} de {n} · sesión {h} de {m}', {
          s: mi.semana,
          n: plan.semanas,
          h: Math.min(semana.length, hechasSemana + 1),
          m: semana.length,
        })}
      </Texto>
      <Barra
        parte={(mi.semana - 1 + hechasSemana / Math.max(1, semana.length)) / plan.semanas}
        descripcion={t('planes.avance', 'Avance del plan')}
      />
      {x.tipo === 'sesion' ? (
        <FilaEntreno
          entreno={x.sesion}
          limites={e.cinta?.limites}
          topes={ajustes}
          accion={
            e.conectando
              ? t('cinta.conectando', 'Conectando…')
              : t('planes.empezar_sesion', 'Empezar sesión {n}', { n: toca ?? 1 })
          }
          destacada
          alto={60}
          inactivo={!puede}
          alTocar={() => void e.empezar(x.sesion)}
        />
      ) : (
        <Texto>{t('planes.semana_lista', 'Semana cumplida. La siguiente empieza el lunes.')}</Texto>
      )}
      <Boton texto={t('planes.ver_plan', 'Ver el plan completo')} clase="plano" alTocar={() => ir(`planes/${mi.id}`)} />
    </Panel>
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
  if (id === 'fuerza') return <PantallaFuerza {...p} />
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
        {seccion === 'casa' && <ListaRutinas ir={ir} />}
        {seccion === 'sueltos' && <Sueltos {...p} />}
      </Aparecer>
    </Pagina>
  )
}
