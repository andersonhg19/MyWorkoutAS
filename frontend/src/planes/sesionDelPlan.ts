import type { Entreno, Intencion, Paso, PasoFijo } from '@sesion/plan'

import { TABLAS, esDescarga, filaDe, planDe } from './catalogo'
import { adaptar, normalizarLimites } from './costo'
import { soloSuave } from './cribado'
import { CAMINAR_MAX_KMH, TROTE_MIN_KMH, imc, ritmosIniciales } from './fisiologia'
import { Bloque, Dosis, Referencia, leerBloques, leerDosis } from './notacion'
import type { FichaSuelta } from './sueltas'
import { bajarAlTope, caminando, prueba5k } from './sustituciones'
import type { Ajuste, IdPlan, LimitesDeUso, PerfilDeEntreno, Plan, SesionDePlan, Zona } from './tipos'

const CALENTAR_CORTO = "3' 60C 0% Z1 + 2' 80C 0% Z1"
const CALENTAR_P5 = "5' 90C 0% Z1"
const CALENTAR_LARGO = "4' 80C 0% Z1 + 6' 88T 1% Z2"
const ENFRIAR = "3' 75C 0% Z1 + 2' 55C 0% Z1"
/* Tras la prueba no se pasa de golpe a caminar. */
const ENFRIAR_PRUEBA = "1' 55V 0% Z1 + 2' 75C 0% Z1 + 2' 55C 0% Z1"
const ENFRIAR_P5 = "5' 80C 0% Z1"

const CALENTAR_MIN_65 = 8
const ARRANQUE_MAX_65 = 3
const INCL_MAX_EMBARAZO = 4
const FACTOR_SEMANA_1 = 0.95
const FACTOR_P2_IMC_35 = 0.9
const SALTO_A_CONFIRMAR_KMH = 2
const MIN_PRINCIPAL = 5

interface Contexto {
  ritmos: Record<Referencia, number>
  corre: boolean
  /** La persona trota, pero a esta velocidad máxima solo se puede caminar. */
  cintaSinTrote: boolean
  lim: LimitesDeUso
  tope: Zona
  arranqueMax: number
}

interface Hecho {
  paso: PasoFijo
  corre: boolean
  limitado: boolean
  fuerte: boolean
}

/** Lo que cambia entre una sesión de plan y una suelta. */
interface Receta {
  id?: IdPlan
  usaCarrera: boolean
  calentar: Plan['calentar']
  primeraSemana: boolean
}

const contextoDe = (receta: Receta, p: PerfilDeEntreno, l: LimitesDeUso, a: Ajuste): Contexto => {
  const lim = normalizarLimites(l)
  if (p.embarazo) lim.inclMax = Math.min(lim.inclMax, INCL_MAX_EMBARAZO)
  const prudencia = receta.id === 'P2' && imc(p.pesoKg, p.alturaCm) >= 35 ? FACTOR_P2_IMC_35 : 1
  const factor = (receta.primeraSemana ? FACTOR_SEMANA_1 : 1) * prudencia * (a.ritmo ?? 1)
  const r = ritmosIniciales(p)
  return {
    ritmos: {
      C: Math.min(CAMINAR_MAX_KMH, r.caminar * factor),
      T: (r.trotar ?? 0) * factor,
      V: (r.cincoK ?? 0) * factor,
    },
    corre: r.trotar !== null && lim.velMax > TROTE_MIN_KMH,
    cintaSinTrote: r.trotar !== null && lim.velMax <= TROTE_MIN_KMH && receta.usaCarrera,
    lim,
    tope: Math.min(a.topeZona ?? 5, soloSuave(p) ? 2 : 5) as Zona,
    arranqueMax: p.edad >= 65 ? ARRANQUE_MAX_65 : Infinity,
  }
}

const ajustarBloques = (bloques: Bloque[], c: Contexto): Bloque[] =>
  bajarAlTope(c.corre ? bloques : bloques.map(caminando), c.tope)

const CALENTAR: Record<Plan['calentar'], string> = {
  corto: CALENTAR_CORTO,
  largo: CALENTAR_LARGO,
  trote: CALENTAR_P5,
}

const calentamientoDe = (tipo: Plan['calentar'], edad: number): Bloque[] => {
  const bloques = leerBloques(CALENTAR[tipo])
  const falta = edad >= 65 ? Math.max(0, CALENTAR_MIN_65 - minutosDe(bloques)) : 0
  return bloques.map((b, i) => (i === 0 ? { ...b, min: b.min + falta } : b))
}

const minutosDe = (bloques: Bloque[]): number => bloques.reduce((s, b) => s + b.min, 0)

const avisoDe = (b: Bloque, corre: boolean, intent: Intencion, prueba: boolean): string => {
  if (prueba)
    return corre ? 'Prueba de 5 km: ritmo parejo, el mejor que puedas sostener' : 'Prueba: 30 minutos a paso vivo'
  if (intent === 'calentar') return b.zona === 1 ? 'Empieza suave, manos libres si puedes' : 'Sube un poco el ritmo'
  if (intent === 'enfriar') return 'Baja el ritmo y respira'
  if (b.zona === 1) return intent === 'recuperar' ? 'Recupera' : 'Paso tranquilo'
  if (b.zona >= 4)
    return corre
      ? 'Fuerte y parejo, sin esprintar'
      : b.incl >= 2
        ? 'Cuesta fuerte, pasos cortos'
        : 'Paso rápido, sin trotar'
  if (b.zona === 3) return corre ? 'Trote firme, frases cortas' : 'Paso firme, frases cortas'
  if (corre) return 'Trote fácil, puedes hablar'
  return b.incl >= 2 ? 'Cuesta: pasos cortos, puedes hablar' : 'Paso vivo, puedes hablar'
}

const ESFUERZO_GUIA: Record<Zona, string> = { 1: '2 a 4', 2: '5 a 6', 3: '7', 4: '8 a 9', 5: '10' }

interface Opciones {
  factor: number
  /** Hasta cuánto se puede alargar para compensar lo que la cinta no da. */
  alargarMax: number
  prueba: boolean
}
const FIJO: Opciones = { factor: 1, alargarMax: 1, prueba: false }

const hacerPaso = (b: Bloque, intent: Intencion, c: Contexto, { factor, alargarMax, prueba } = FIJO): Hecho => {
  const pedida = (c.ritmos[b.ref] * b.pct) / 100
  /* Recuperar por debajo de 6 km/h es caminar, aunque el ritmo salga del de carrera. */
  const corre = b.ref !== 'C' && !(b.zona === 1 && pedida < TROTE_MIN_KMH)
  const principal = intent !== 'calentar' && intent !== 'enfriar'
  const r = adaptar(
    {
      kmh: intent === 'calentar' ? Math.min(pedida, c.arranqueMax) : pedida,
      incl: b.incl,
      corre,
      zona: b.zona,
      inclFija: prueba || b.min <= 1,
      velPiso: corre ? Math.min(TROTE_MIN_KMH, c.ritmos[b.ref]) : undefined,
      /* Sin cuesta no se exige caminar más rápido que el paso vivo de la persona. */
      velTope: corre ? undefined : Math.max(Math.min(pedida, CAMINAR_MAX_KMH), c.ritmos.C),
    },
    c.lim,
  )
  const largo = principal && !prueba ? Math.min(r.alargar, alargarMax) : 1
  const cue = avisoDe({ ...b, incl: r.incl }, corre, intent, prueba)
  return {
    paso: {
      type: 'steady',
      duration: Math.max(5, Math.round((b.min * 60 * factor * largo) / 5) * 5),
      speed: r.kmh,
      incline: r.incl,
      intent,
      cue: r.limitado ? `${cue}. Busca un esfuerzo de ${ESFUERZO_GUIA[b.zona]} sobre 10` : cue,
    },
    corre,
    limitado: r.limitado,
    fuerte: r.alcance > 1.05,
  }
}

const kmDe = (hechos: Hecho[]): number =>
  hechos.reduce((s, h) => s + (h.corre ? (h.paso.speed * h.paso.duration) / 3600 : 0), 0)

const repetir = (hechos: Hecho[], veces: number): Hecho[] => Array.from({ length: veces }, () => hechos).flat()

const intencionDe = (b: Bloque, c: Contexto, dosis: Dosis): Intencion => {
  if (b.zona === 1 && dosis.bloques.length > 1) return 'recuperar'
  return b.ref !== 'C' && c.corre ? 'correr' : 'caminar'
}

interface Partes {
  calentar: Hecho[]
  principal: Hecho[]
  enfriar: Hecho[]
  minutos: number
}

const armar = ({ id, calentar: tipo }: Receta, edad: number, dosis: Dosis, c: Contexto, a: Ajuste): Partes => {
  const deCalentar = ajustarBloques(calentamientoDe(tipo, edad), c)
  const deEnfriar = ajustarBloques(
    leerBloques(dosis.prueba5k ? ENFRIAR_PRUEBA : tipo === 'trote' ? ENFRIAR_P5 : ENFRIAR),
    c,
  )
  const bloques = ajustarBloques(dosis.bloques, c)
  const calentar = deCalentar.map((b) => hacerPaso(b, 'calentar', c))
  const enfriar = deEnfriar.map((b) => hacerPaso(b, 'enfriar', c))
  const principal = (factor: number, alargarMax = 1) =>
    bloques.map((b, i) =>
      hacerPaso(b, intencionDe(dosis.bloques[i], c, dosis), c, { factor, alargarMax, prueba: dosis.prueba5k }),
    )

  const fijos = minutosDe(deCalentar) + minutosDe(deEnfriar)
  const largo = minutosDe(bloques) * dosis.veces
  let factor = a.minutos ?? 1
  if (a.maxMinutos !== undefined) {
    factor = Math.min(factor, Math.max(MIN_PRINCIPAL, a.maxMinutos - fijos) / largo)
  }
  if (a.maxKmCarrera !== undefined && id !== 'P5') {
    const km = kmDe(principal(factor)) * dosis.veces
    const cabe = Math.max(0, a.maxKmCarrera - kmDe(calentar))
    if (km > cabe) factor = Math.max((factor * cabe) / km, MIN_PRINCIPAL / largo)
  }
  const recortada = factor < 1 || a.maxKmCarrera !== undefined
  const alargarMax = recortada ? 1 : Math.max(1, ((a.maxMinutos ?? Infinity) - fijos) / (largo * factor))
  return { calentar, principal: principal(factor, alargarMax), enfriar, minutos: fijos + largo * factor }
}

const esfuerzoDe = (bloques: Bloque[]): number => {
  const zona = Math.max(...bloques.map((b) => b.zona))
  if (zona >= 4 || (zona === 3 && bloques.length > 1)) return 7
  return zona === 3 ? 6 : zona === 2 ? 5 : 3
}

const avisosDe = (id: IdPlan | undefined, p: PerfilDeEntreno, c: Contexto, todos: Hecho[], a: Ajuste): string[] => {
  const v = todos.map((h) => h.paso.speed)
  const avisos: string[] = []
  if (c.cintaSinTrote) avisos.push('Con tu velocidad máxima no se puede trotar: hoy es caminando')
  if (todos.some((h) => h.limitado))
    avisos.push('Tu cinta o tus límites no llegan a la intensidad pedida: guíate por el esfuerzo')
  if (todos.some((h) => h.fuerte))
    avisos.push('Tu cinta no baja tanto la velocidad: si se siente fuerte, acorta la sesión')
  if (v.some((x, i) => i > 0 && x - v[i - 1] > SALTO_A_CONFIRMAR_KMH)) {
    avisos.push(
      `Hay subidas de más de 2 km/h. La máxima de hoy es ${Math.max(...v)
        .toFixed(1)
        .replace('.', ',')} km/h`,
    )
  }
  if (p.betabloqueante || p.embarazo) avisos.push('Guíate por el esfuerzo y el habla, no por el pulso')
  if (id === 'P5' && (p.edad > 60 || imc(p.pesoKg, p.alturaCm) >= 30)) {
    avisos.push('Haz cada semana dos veces antes de pasar a la siguiente')
  }
  if (id === 'P5' && a.maxKmCarrera !== undefined && kmDe(todos) > a.maxKmCarrera) {
    avisos.push('Hoy trotas bastante más que en el último mes: puedes repetir la semana anterior')
  }
  return avisos
}

type Generada = Omit<SesionDePlan, 'id' | 'name' | 'plan'>

const generar = (
  receta: Receta,
  texto: string,
  perfil: PerfilDeEntreno,
  limites: LimitesDeUso,
  ajuste: Ajuste,
  url?: string,
): Generada => {
  const c = contextoDe(receta, perfil, limites, ajuste)
  const leida = leerDosis(texto)
  const dosis = leida.prueba5k ? prueba5k(c.corre ? Math.min(c.ritmos.V, c.lim.velMax) : null) : leida
  const { calentar, principal, enfriar, minutos } = armar(receta, perfil.edad, dosis, c, ajuste)
  const todos = [...calentar, ...repetir(principal, dosis.veces), ...enfriar]
  const pasos = (hechos: Hecho[]): Paso[] => hechos.map((h) => h.paso)
  const centro: Paso[] =
    dosis.veces > 1 ? [{ type: 'repeat', times: dosis.veces, steps: pasos(principal) }] : pasos(principal)
  return {
    schema: 'treadmill-workout/1',
    steps: [...pasos(calentar), ...centro, ...pasos(enfriar)],
    source: { name: 'MyWorkoutAS', license: 'MIT', ...(url && { url }) },
    minutosPrevistos: Number(minutos.toFixed(1)),
    esfuerzoPrevisto: esfuerzoDe(ajustarBloques(dosis.bloques, c)),
    kmCarrera: Number(kmDe(todos).toFixed(2)),
    limitadaPorCinta: todos.some((h) => h.limitado),
    avisos: avisosDe(receta.id, perfil, c, todos, ajuste),
  }
}

/** `semana` y `sesion` empiezan en 1. Lanza RangeError si no existen o si los límites no son válidos. */
export const sesionDelPlan = (
  planId: IdPlan,
  semana: number,
  sesion: number,
  perfil: PerfilDeEntreno,
  limites: LimitesDeUso,
  ajuste: Ajuste = {},
): SesionDePlan => {
  const { nombre, usaCarrera, calentar, url } = planDe(planId)
  const texto = TABLAS[planId][filaDe(planId, semana)][sesion - 1]
  if (!texto) throw new RangeError(`La semana ${semana} del plan ${planId} no tiene sesión ${sesion}`)
  const receta = { id: planId, usaCarrera, calentar, primeraSemana: semana === 1 }
  return {
    ...generar(receta, texto, perfil, limites, ajuste, url),
    id: `${planId}-s${semana}-${sesion}`.toLowerCase(),
    name: `${nombre}, semana ${semana}, sesión ${sesion}`,
    plan: { id: planId, semana, sesion, descarga: esDescarga(planId, semana), opcional: leerDosis(texto).opcional },
  }
}

/** Una sesión fuera de plan, también a la medida de la persona. */
export const sesionSuelta = (
  ficha: FichaSuelta,
  perfil: PerfilDeEntreno,
  limites: LimitesDeUso,
  ajuste: Ajuste = {},
): Entreno & Generada => ({
  ...generar(
    {
      usaCarrera: ficha.tipo === 'correr',
      calentar: ficha.pide === 'cincoK' ? 'largo' : 'corto',
      primeraSemana: false,
    },
    ficha.bloques,
    perfil,
    limites,
    ajuste,
    ficha.url,
  ),
  id: `suelta-${ficha.id}`,
  name: ficha.nombre,
})
