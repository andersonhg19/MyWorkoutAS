/* Qué hacer al cerrar la semana y al volver después de un descanso. Son reglas propias y prudentes, apoyadas en el
   esfuerzo percibido (RPE) como recomienda el ACSM: fácil → un punto más de cuesta; duro o con dolor → repetir o bajar.
   Al progresar sube primero la cuesta y después la velocidad; al bajar, al revés. */
import { NIVELES, esDescarga, planDe } from './catalogo'
import type { Ajuste, IdPlan, NivelPlan } from './tipos'

export interface SemanaHecha {
  planId: IdPlan
  semana: number
  /** Solo sesiones obligatorias. */
  minutosPrevistos: number
  minutosHechos: number
  /** Promedio de (esfuerzo sentido − `esfuerzoPrevisto`). */
  diferenciaEsfuerzo: number
  /** El mayor de la semana, de 0 a 10. */
  dolor: number
  /** Alguna sesión terminó con «Me siento mal». */
  sintomas?: boolean
  /** El `ritmo` y la cuesta extra con que se entrenó esa semana. */
  ritmo?: number
  inclExtra?: number
  sesionLargaMin?: number
  carreraLargaKm?: number
}

export interface AjusteSemanal extends Ajuste {
  accion: 'subir' | 'repetir' | 'bajar' | 'revisar_salud' | 'terminado'
  semana: number
  ritmo: number
  inclExtra: number
  ofrecerPlanMasSuave: boolean
  mensaje: string
}

type Decision = 'subir' | 'repetir' | 'bajar' | 'revisar_salud'

const BAJA_RITMO = 0.95
const SUBE_RITMO = 1.02
/** Cuesta extra máxima: más carga demasiado la pantorrilla. */
const INCL_EXTRA_MAX = 3
const SEMANAS_EN_30_DIAS = 4

const decidir = (s: SemanaHecha): Decision => {
  if (s.sintomas) return 'revisar_salud'
  const cumple = s.minutosPrevistos > 0 ? s.minutosHechos / s.minutosPrevistos : 0
  if (s.dolor >= 4 || cumple < 0.5 || s.diferenciaEsfuerzo >= 3) return 'bajar'
  return cumple < 0.8 || s.diferenciaEsfuerzo >= 2 ? 'repetir' : 'subir'
}

const repetidasSeguidas = (historial: SemanaHecha[]): number => {
  let n = 0
  while (n < historial.length && decidir(historial[historial.length - 1 - n]) === 'repetir') n += 1
  return n
}

const mayor = (historial: SemanaHecha[], campo: 'sesionLargaMin' | 'carreraLargaKm'): number =>
  Math.max(0, ...historial.slice(-SEMANAS_EN_30_DIAS).map((s) => s[campo] ?? 0))

/** Caminar: 20 % más que la sesión más larga del mes. Correr: 10 % más de distancia. */
const topes = (historial: SemanaHecha[], planId: IdPlan): Ajuste => {
  const km = mayor(historial, 'carreraLargaKm')
  const min = mayor(historial, 'sesionLargaMin')
  if (planDe(planId).tipo === 'correr' && km > 0) return { maxKmCarrera: Number((km * 1.1).toFixed(2)) }
  return min > 0 ? { maxMinutos: Math.round(min * 1.2) } : {}
}

const MENSAJES: Record<AjusteSemanal['accion'], string> = {
  subir: 'Vas bien: sigue la próxima semana.',
  repetir: 'Repite esta semana antes de subir.',
  bajar: 'Bajamos un paso para que te recuperes.',
  revisar_salud: 'Antes de seguir, responde otra vez las preguntas de salud.',
  terminado: 'Terminaste el plan. Mide tus ritmos otra vez y elige el siguiente.',
}

/** `historial` va de la semana más vieja a la más reciente. */
export const siguienteAjuste = (historial: SemanaHecha[]): AjusteSemanal => {
  const ultima = historial[historial.length - 1]
  if (!ultima) {
    return {
      accion: 'subir',
      semana: 1,
      ritmo: 1,
      inclExtra: 0,
      ofrecerPlanMasSuave: false,
      mensaje: 'Empieza por la semana 1.',
    }
  }
  const { planId, semana } = ultima
  const plan = planDe(planId)
  const decision = decidir(ultima)
  const repetidas = repetidasSeguidas(historial.filter((s) => s.planId === planId))
  const termina = decision === 'subir' && !plan.ciclo && semana >= plan.semanas
  const siguiente =
    decision === 'subir' ? semana + (termina ? 0 : 1) : decision === 'bajar' ? Math.max(1, semana - 1) : semana

  let ritmo = ultima.ritmo ?? 1
  let inclExtra = ultima.inclExtra ?? 0
  const caminando = plan.tipo === 'caminar'
  if (decision === 'bajar' || repetidas === 2) {
    if (caminando && inclExtra > 0) inclExtra -= 1
    else ritmo *= BAJA_RITMO
  }
  const dosFaciles = historial.slice(-2).filter((s) => s.planId === planId && s.diferenciaEsfuerzo <= -2).length === 2
  const enDescarga = [...historial.slice(-2), { planId, semana: siguiente }].some((s) => esDescarga(s.planId, s.semana))
  if (decision === 'subir' && dosFaciles && !enDescarga) {
    if (caminando && inclExtra < INCL_EXTRA_MAX) inclExtra += 1
    else ritmo *= SUBE_RITMO
  }

  const accion = termina ? 'terminado' : decision
  return {
    accion,
    semana: siguiente,
    ritmo: Number(ritmo.toFixed(3)),
    inclExtra,
    ofrecerPlanMasSuave: repetidas >= 3,
    mensaje: MENSAJES[accion],
    ...topes(historial, planId),
  }
}

export interface Ausencia {
  planId: IdPlan
  nivel: NivelPlan
  /** La semana que tocaba. */
  semana: number
  /** 0 si no completó ninguna. */
  ultimaCompletada: number
  dias: number
  porEnfermedad?: boolean
}

export interface Regreso {
  planId: IdPlan
  nivel: NivelPlan
  semana: number
  primeraSesion: Ajuste
  restoDeSemana: Ajuste
  recalibrar: boolean
  cribadoNuevo: boolean
  mensaje: string
}

/** Un escalón más suave del mismo plan, si lo tiene. */
const nivelMasSuave = (planId: IdPlan, nivel: NivelPlan): NivelPlan => {
  const { niveles } = planDe(planId)
  const i = NIVELES.indexOf(nivel)
  return [...niveles].reverse().find((n) => NIVELES.indexOf(n) < i) ?? nivel
}

const regresoPorDias = ({ planId, nivel, semana, ultimaCompletada, dias }: Ausencia): Regreso => {
  const base = { planId, nivel, recalibrar: false, cribadoNuevo: false, restoDeSemana: {} }
  if (dias < 7) return { ...base, semana, primeraSesion: {}, mensaje: 'Sigue donde ibas. No hay que reponer sesiones.' }
  if (dias < 14) {
    const mensaje = 'Repite la última semana que completaste. La primera sesión va más suave.'
    return { ...base, semana: Math.max(1, ultimaCompletada), primeraSesion: { ritmo: 0.95, topeZona: 3 }, mensaje }
  }
  const suave = {
    primeraSesion: { ritmo: 0.9, minutos: 0.9, topeZona: 3 } as Ajuste,
    restoDeSemana: { topeZona: 3 } as Ajuste,
  }
  if (dias < 28) {
    return {
      ...base,
      ...suave,
      semana: Math.max(1, semana - 2),
      mensaje: 'Volvemos dos semanas atrás, sin tramos fuertes.',
    }
  }
  if (dias < 56) {
    const bloqueAnterior = Math.max(0, Math.ceil(semana / 4) - 2) * 4 + 1
    return {
      ...base,
      ...suave,
      semana: bloqueAnterior,
      recalibrar: true,
      mensaje: 'Retomamos desde un bloque anterior, más suave. Mide tus ritmos otra vez.',
    }
  }
  /* Tras 8 semanas o más se pierde buena parte de lo ganado: desde el principio y un nivel más abajo si lo hay. */
  const mensaje = 'Pasó bastante tiempo: responde las preguntas de salud y empezamos de nuevo, más suave.'
  return {
    ...base,
    ...suave,
    nivel: nivelMasSuave(planId, nivel),
    semana: 1,
    recalibrar: true,
    cribadoNuevo: true,
    mensaje,
  }
}

/** El descanso no se castiga ni se recupera con sesiones extra. */
export const semanaTrasAusencia = (ausencia: Ausencia): Regreso => {
  const regreso = regresoPorDias(ausencia)
  if (!ausencia.porEnfermedad) return regreso
  return {
    ...regreso,
    primeraSesion: { ...regreso.primeraSesion, topeZona: 1, maxMinutos: 20 },
    mensaje: `${regreso.mensaje} Vuelve sin fiebre ni síntomas; si fue algo serio, con alta médica.`,
  }
}
