import type { Entreno, Intencion, Paso, PasoFijo } from '@sesion/plan'

import { esDescarga, filaDe, planDe, tablaDe } from './catalogo'
import { adaptar, normalizarLimites } from './costo'
import { soloSuave } from './cribado'
import { TROTE_MIN_KMH, imc } from './fisiologia'
import { caminarMaximo, metDe, recortarAlTope, ritmosDe, topeMet } from './niveles'
import { Bloque, Dosis, Referencia, leerBloques, leerDosis } from './notacion'
import type { FichaSuelta } from './sueltas'
import { bajarAlTope, caminando, prueba5k } from './sustituciones'
import type {
  Ajuste,
  IdPlan,
  LimitesDeUso,
  NivelPlan,
  PerfilDeEntreno,
  Plan,
  SesionDePlan,
  TipoPlan,
  Zona,
} from './tipos'

const CALENTAR_CORTO = "3' 60C 0% Z1 + 2' 80C 0% Z1"
const CALENTAR_LARGO = "4' 80C 0% Z1 + 6' 88T 1% Z2"
const ENFRIAR = "3' 75C 0% Z1 + 2' 55C 0% Z1"
/* Tras la prueba no se pasa de golpe a caminar. */
const ENFRIAR_PRUEBA = "1' 55V 0% Z1 + 2' 75C 0% Z1 + 2' 55C 0% Z1"

const CALENTAR_MIN_65 = 8
const ARRANQUE_MAX_65 = 3
const INCL_MAX_EMBARAZO = 4
const FACTOR_SEMANA_1 = 0.95
/* Con IMC de 35 o más, caminar algo más lento: la carga en la rodilla sube con la velocidad (Browning y Kram 2007). */
const FACTOR_CAMINAR_IMC_35 = 0.9
const SALTO_A_CONFIRMAR_KMH = 2
const MIN_PRINCIPAL = 5
/** Más cuesta extra que esto carga demasiado la pantorrilla. */
const INCL_EXTRA_MAX = 3

interface Contexto {
  ritmos: Record<Referencia, number>
  corre: boolean
  /** El plan es de correr, pero a esta velocidad máxima solo se puede caminar. */
  cintaSinTrote: boolean
  lim: LimitesDeUso
  tope: Zona
  topeMet: number
  caminarMax: number
  inclExtra: number
  arranqueMax: number
}

interface Hecho {
  paso: PasoFijo
  corre: boolean
  limitado: boolean
  fuerte: boolean
  recortado: boolean
  met: number
}

/** Lo que cambia entre una sesión de plan y una suelta. */
interface Receta {
  id?: IdPlan
  nivel: NivelPlan
  tipo: TipoPlan
  calentar: Plan['calentar']
  primeraSemana: boolean
}

const contextoDe = (receta: Receta, p: PerfilDeEntreno, l: LimitesDeUso, a: Ajuste): Contexto => {
  const lim = normalizarLimites(l)
  if (p.embarazo) lim.inclMax = Math.min(lim.inclMax, INCL_MAX_EMBARAZO)
  const prudencia = receta.tipo === 'caminar' && imc(p.pesoKg, p.alturaCm) >= 35 ? FACTOR_CAMINAR_IMC_35 : 1
  const factor = (receta.primeraSemana ? FACTOR_SEMANA_1 : 1) * (a.ritmo ?? 1)
  const r = ritmosDe(p, receta.nivel)
  const caminarMax = caminarMaximo(p.alturaCm)
  /* Desde los 65 no se supone un trote: solo si la persona lo midió. */
  const trotaMedido = Boolean(p.ritmoTrotar || p.ritmo5k)
  const puedeCorrer = receta.tipo === 'correr' && p.correPermitido && !p.embarazo && (p.edad < 65 || trotaMedido)
  return {
    ritmos: { C: Math.min(caminarMax, r.C * factor * prudencia), T: r.T * factor, V: r.V * factor },
    corre: puedeCorrer && lim.velMax > TROTE_MIN_KMH,
    cintaSinTrote: puedeCorrer && lim.velMax <= TROTE_MIN_KMH,
    lim,
    tope: Math.min(a.topeZona ?? 5, soloSuave(p) ? 2 : 5) as Zona,
    topeMet: topeMet(receta.nivel, p.sexo, receta.tipo),
    caminarMax,
    inclExtra: receta.tipo === 'caminar' ? Math.max(0, Math.min(INCL_EXTRA_MAX, a.inclExtra ?? 0)) : 0,
    arranqueMax: p.edad >= 65 ? ARRANQUE_MAX_65 : Infinity,
  }
}

const ajustarBloques = (bloques: Bloque[], c: Contexto): Bloque[] =>
  bajarAlTope(c.corre ? bloques : bloques.map(caminando), c.tope)

const CALENTAR: Record<Plan['calentar'], string> = { corto: CALENTAR_CORTO, largo: CALENTAR_LARGO, ninguno: '' }

const minutosDe = (bloques: Bloque[]): number => bloques.reduce((s, b) => s + b.min, 0)

/* Sin calentamiento (paseo tras comer), desde los 65 se arranca igual con dos minutos suaves. */
const ARRANQUE_SUAVE = "2' 65C 0% Z1"

const calentamientoDe = (tipo: Plan['calentar'], edad: number): Bloque[] => {
  if (tipo === 'ninguno') return edad >= 65 ? leerBloques(ARRANQUE_SUAVE) : []
  const bloques = leerBloques(CALENTAR[tipo])
  const falta = edad >= 65 ? Math.max(0, CALENTAR_MIN_65 - minutosDe(bloques)) : 0
  return bloques.map((b, i) => (i === 0 ? { ...b, min: b.min + falta } : b))
}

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
  /* La cuesta extra del seguimiento va solo en los tramos de trabajo caminando. */
  const incl = principal && !corre && b.zona >= 2 ? b.incl + c.inclExtra : b.incl
  const r = adaptar(
    {
      kmh: intent === 'calentar' ? Math.min(pedida, c.arranqueMax) : pedida,
      incl,
      corre,
      zona: b.zona,
      inclFija: prueba || b.min <= 1,
      velPiso: corre ? Math.min(TROTE_MIN_KMH, c.ritmos[b.ref]) : undefined,
      /* Sin cuesta no se exige caminar más rápido que el paso vivo de la persona. */
      velTope: corre ? undefined : Math.min(c.caminarMax, Math.max(pedida, c.ritmos.C)),
    },
    c.lim,
  )
  /* El tope del nivel manda sobre todo lo demás, incluida la cuesta que se sube para compensar la cinta. */
  const t = recortarAlTope(r.kmh, r.incl, corre, c.topeMet, c.lim.velMin)
  const largo = principal && !prueba && !t.recortado ? Math.min(r.alargar, alargarMax) : 1
  const cue = avisoDe({ ...b, incl: t.incl }, corre, intent, prueba)
  return {
    paso: {
      type: 'steady',
      duration: Math.max(5, Math.round((b.min * 60 * factor * largo) / 5) * 5),
      speed: t.kmh,
      incline: t.incl,
      intent,
      cue: r.limitado ? `${cue}. Busca un esfuerzo de ${ESFUERZO_GUIA[b.zona]} sobre 10` : cue,
    },
    corre,
    limitado: r.limitado && !t.recortado,
    fuerte: r.alcance > 1.05 && !t.recortado,
    recortado: t.recortado,
    met: metDe(t.kmh, t.incl, corre),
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
  const enfriarTexto = tipo === 'ninguno' ? '' : dosis.prueba5k ? ENFRIAR_PRUEBA : ENFRIAR
  const deEnfriar = ajustarBloques(leerBloques(enfriarTexto), c)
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
  if (a.maxKmCarrera !== undefined && id !== 'cero-a-5k') {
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
  if (todos.some((h) => h.recortado))
    avisos.push('Bajamos la velocidad o la cuesta para no pasar el tope de tu nivel: si te queda corto, sube de nivel')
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
  if (id === 'cero-a-5k' && (p.edad > 60 || imc(p.pesoKg, p.alturaCm) >= 30)) {
    avisos.push('Haz cada semana dos veces antes de pasar a la siguiente')
  }
  if (id === 'cero-a-5k' && a.maxKmCarrera !== undefined && kmDe(todos) > a.maxKmCarrera) {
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
    topeMet: c.topeMet,
    metMax: Number(Math.max(...todos.map((h) => h.met)).toFixed(2)),
    limitadaPorCinta: todos.some((h) => h.limitado),
    recortadaPorNivel: todos.some((h) => h.recortado),
    avisos: avisosDe(receta.id, perfil, c, todos, ajuste),
  }
}

/** `semana` y `sesion` empiezan en 1. Lanza RangeError si no existen o si los límites no son válidos. */
export const sesionDelPlan = (
  planId: IdPlan,
  nivel: NivelPlan,
  semana: number,
  sesion: number,
  perfil: PerfilDeEntreno,
  limites: LimitesDeUso,
  ajuste: Ajuste = {},
): SesionDePlan => {
  const { nombre, tipo, calentar, fuentes } = planDe(planId)
  const texto = tablaDe(planId, nivel)[filaDe(planId, semana)][sesion - 1]
  if (!texto) throw new RangeError(`La semana ${semana} del plan ${planId} no tiene sesión ${sesion}`)
  const receta: Receta = { id: planId, nivel, tipo, calentar, primeraSemana: semana === 1 }
  return {
    ...generar(receta, texto, perfil, limites, ajuste, fuentes[0]?.url),
    id: `${planId}-${nivel}-s${semana}-${sesion}`,
    name: `${nombre}, semana ${semana}, sesión ${sesion}`,
    plan: {
      id: planId,
      nivel,
      semana,
      sesion,
      descarga: esDescarga(planId, semana),
      opcional: leerDosis(texto).opcional,
    },
  }
}

/** Nivel con que se calcula una sesión suelta si no se dice otro. */
export const nivelDeSuelta = (ficha: FichaSuelta): NivelPlan => (ficha.pide ? 'intermedio' : 'principiante')

/** Una sesión fuera de plan, también a la medida de la persona. */
export const sesionSuelta = (
  ficha: FichaSuelta,
  perfil: PerfilDeEntreno,
  limites: LimitesDeUso,
  ajuste: Ajuste = {},
  nivel: NivelPlan = nivelDeSuelta(ficha),
): Entreno & Generada => ({
  ...generar(
    {
      nivel,
      tipo: ficha.tipo === 'correr' || /[TV] /.test(ficha.bloques) ? 'correr' : 'caminar',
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
