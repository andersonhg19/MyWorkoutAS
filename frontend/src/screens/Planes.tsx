import React, { useEffect, useMemo, useState } from 'react'

import { Linking, View } from 'react-native'

import { hayBluetooth } from '@cinta'
import type { TipoArte } from '@componentes/Arte'
import { Boton } from '@componentes/Boton'
import { Chips } from '@componentes/Chips'
import { FilaEntreno } from '@componentes/FilaEntreno'
import { Aviso, Fila, Opciones, Pagina, Panel } from '@componentes/Panel'
import { Tarjeta } from '@componentes/Tarjeta'
import { Texto } from '@componentes/Texto'
import { useCuenta } from '@contextos/Cuenta'
import { T, useT } from '@contextos/Idioma'
import { guardarImportado, leerImportados, quitarImportado } from '@logica/almacen'
import { PERSONA_MEDIA, sueltasDe } from '@logica/entrenos'
import { aFecha } from '@logica/formato'
import { importarEntreno } from '@logica/importar'
import { empezarPlan, perfilDeEntreno } from '@logica/miPlan'
import { limitesDeUso, topeDeSalud } from '@logica/propuesta'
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
      <Panel>
        <Texto>{plan.paraQuien}</Texto>
        <Texto>{plan.queEsperar}</Texto>
        <Texto color={c.tinta2}>
          {t('planes.duracion', '{semanas} semanas, {sesiones} sesiones por semana', {
            semanas: plan.semanas,
            sesiones: plan.sesionesPorSemana,
          })}
          {`. ${durezaDe(t, plan)}.`}
        </Texto>
        {perfil && plan.minutosMax - persona.minutosPorSesion > RECORTE_VISIBLE && (
          <Texto tam={15} color={c.tinta2}>
            {t('planes.recorte', 'Tiene sesiones de hasta {a} min. Las recortamos a tus {b} min, y avanzarás menos.', {
              a: Math.round(plan.minutosMax),
              b: persona.minutosPorSesion,
            })}
          </Texto>
        )}
        {plan.requiereRevision && (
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
        {actual ? (
          <Boton
            texto={t('planes.dejar', 'Dejar este plan')}
            clase="plano"
            alTocar={() => void guardarPlan(null).then(() => ir('planes'))}
          />
        ) : (
          perfil &&
          !faltan.length && (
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
                alTocar={() => void guardarPlan(empezarPlan(id, aFecha())).then(() => ir('hoy'))}
              />
            </>
          )
        )}
      </Panel>
      <Opciones
        rotulo={t('planes.semana', 'Semana')}
        valor={semana}
        opciones={Array.from({ length: plan.semanas }, (_, n) => [n + 1, String(n + 1)] as const)}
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
      <Panel titulo={t('planes.respaldo', 'En qué se basa')}>
        <Texto>{plan.respaldo}</Texto>
        {plan.url && (
          <Boton
            texto={t('planes.estudio', 'Ver el estudio')}
            clase="plano"
            alTocar={() => void Linking.openURL(plan.url!)}
          />
        )}
      </Panel>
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
  const visibles = fichas.filter(
    ({ plan, faltan }) =>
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
    <>
      <Chips valor={filtro} opciones={opciones} alElegir={setFiltro} />
      <Chips
        rotulo={t('planes.tiempo', 'Sesiones de hasta')}
        valor={tiempo}
        opciones={[
          [0, t('planes.da_igual', 'Da igual')],
          [30, '30 min'],
          [45, '45 min'],
          [60, '60 min'],
        ]}
        alElegir={setTiempo}
      />
      {!visibles.length && <Texto>{t('planes.ninguno', 'Ningún plan cumple esos filtros.')}</Texto>}
      {visibles.map(({ plan, faltan, recomendado }) => {
        const detalle = recomendado
          ? t('planes.recomendado', 'Recomendado')
          : t('planes.semanas', '{n} semanas', { n: plan.semanas })
        return (
          <View key={plan.id} style={{ gap: 6 }}>
            <Tarjeta
              tipo={tipoDePlan(plan)}
              alto={recomendado ? 210 : 176}
              pose={recomendado ? (plan.usaCarrera ? 'corre' : 'hola') : undefined}
              marca={recomendado ? detalle : t('planes.semanas', '{n} semanas', { n: plan.semanas })}
              titulo={plan.nombre}
              sub={plan.paraQuien}
              datos={[
                durezaDe(t, plan),
                t('planes.dias_sem', '{n} días/sem', { n: plan.sesionesPorSemana }),
                t('planes.hasta_min', 'hasta {n} min', { n: Math.round(plan.minutosMax) }),
              ]}
              etiqueta={`${plan.nombre}: ${detalle}`}
              alTocar={() => ir(`planes/${plan.id}`)}
            />
            {faltan.length > 0 && (
              <Texto tam={15} color={c.aviso}>
                {t('planes.te_falta', 'Te falta: {que}.', { que: faltan.join('; ') })}
              </Texto>
            )}
          </View>
        )
      })}
    </>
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
        {tipos.length < nombres.length && (
          <Texto tam={15} color={c.tinta2}>
            {t('sueltas.faltan', 'Hay más según tus datos: si corres y cuánto te mueves.')}
          </Texto>
        )}
      </Panel>
      <Panel titulo={t('planes.tuyos', 'Los que traes tú')}>
        {importados.map((x) => fila(x, () => void quitarImportado(x.id).then(setImportados)))}
        <Boton texto={t('planes.importar', 'Importar de Zwift o QZ')} alTocar={() => void importar()} />
        <Aviso texto={error} />
      </Panel>
    </>
  )
}

export const Planes: React.FC<Comun & { id?: string }> = (p) => {
  const { id, ir } = p
  const { perfil } = useCuenta()
  const t = useT()
  const elegido = PLANES.find((x) => x.id === id)
  if (elegido) return <Detalle {...p} id={elegido.id} key={elegido.id} />
  if (id?.startsWith('serie-')) return <PantallaSerie {...p} id={id.slice(6)} />
  if (id === 'fuerza') return <PantallaFuerza {...p} />
  const trota = !!perfil && perfilDeEntreno(perfil).correPermitido
  const miPlan = perfil?.plan && !perfil.plan.terminado ? perfil.plan : null
  return (
    <Pagina titulo={t('menu.planes', 'Planes')}>
      {miPlan && (
        <Panel titulo={t('planes.sigues', 'Sigues con')}>
          <Fila
            texto={planDe(miPlan.id).nombre}
            detalle={t('planes.punto', 'Semana {s}, {h} hechas', { s: miPlan.semana, h: miPlan.hechas.length })}
            alTocar={() => ir(`planes/${miPlan.id}`)}
          />
        </Panel>
      )}
      <ListaSeries ir={ir} trota={trota} />
      <Catalogo {...p} />
      <TarjetaFuerza ir={ir} />
      <ListaRutinas ir={ir} />
      <Sueltos {...p} />
    </Pagina>
  )
}
