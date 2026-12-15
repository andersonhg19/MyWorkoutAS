/* Qué hacer al cerrar la semana y al volver después de un descanso. Son reglas propias y prudentes. */
import { esDescarga, planDe } from './catalogo'
import type { Ajuste, IdPlan } from './tipos'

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
  /** El `ritmo` con el que se entrenó esa semana. */
  ritmo?: number
  sesionLargaMin?: number
  carreraLargaKm?: number
}

export interface AjusteSemanal extends Ajuste {
  accion: 'subir' | 'repetir' | 'bajar' | 'revisar_salud' | 'terminado'
  semana: number
  ritmo: number
  ofrecerPlanMasSuave: boolean
  mensaje: string
}

type Decision = 'subir' | 'repetir' | 'bajar' | 'revisar_salud'

const BAJA_RITMO = 0.95
const SUBE_RITMO = 1.02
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
  if (planDe(planId).usaCarrera && km > 0) return { maxKmCarrera: Number((km * 1.1).toFixed(2)) }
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
    return { accion: 'subir', semana: 1, ritmo: 1, ofrecerPlanMasSuave: false, mensaje: 'Empieza por la semana 1.' }
  }
  const { planId, semana } = ultima
  const plan = planDe(planId)
  const decision = decidir(ultima)
  const repetidas = repetidasSeguidas(historial.filter((s) => s.planId === planId))
  const termina = decision === 'subir' && !plan.ciclo && semana >= plan.semanas
  const siguiente =
    decision === 'subir' ? semana + (termina ? 0 : 1) : decision === 'bajar' ? Math.max(1, semana - 1) : semana

  let ritmo = ultima.ritmo ?? 1
  if (decision === 'bajar' || repetidas === 2) ritmo *= BAJA_RITMO
  const dosFaciles = historial.slice(-2).filter((s) => s.planId === planId && s.diferenciaEsfuerzo <= -2).length === 2
  const enDescarga = [...historial.slice(-2), { planId, semana: siguiente }].some((s) => esDescarga(s.planId, s.semana))
  if (decision === 'subir' && dosFaciles && !enDescarga) ritmo *= SUBE_RITMO

  const accion = termina ? 'terminado' : decision
  return {
    accion,
    semana: siguiente,
    ritmo: Number(ritmo.toFixed(3)),
    ofrecerPlanMasSuave: repetidas >= 3,
    mensaje: MENSAJES[accion],
    ...topes(historial, planId),
  }
}

export interface Ausencia {
  planId: IdPlan
  /** La semana que tocaba. */
  semana: number
  /** 0 si no completó ninguna. */
  ultimaCompletada: number
  dias: number
  porEnfermedad?: boolean
}

export interface Regreso {
  planId: IdPlan
  semana: number
  primeraSesion: Ajuste
  restoDeSemana: Ajuste
  recalibrar: boolean
  cribadoNuevo: boolean
  /** Plan al que volver tras 2 a 4 semanas de base. */
  volverA?: IdPlan
  mensaje: string
}

const UN_NIVEL_MENOS: Record<IdPlan, IdPlan> = {
  P1: 'P1',
  P2: 'P1',
  P3: 'P2',
  P4: 'P1',
  P5: 'P1',
  P6: 'P4',
  P7: 'P4',
  P8: 'P1',
}

const regresoPorDias = ({ planId, semana, ultimaCompletada, dias }: Ausencia): Regreso => {
  const base = { planId, recalibrar: false, cribadoNuevo: false, restoDeSemana: {} }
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
    const conBase = planId === 'P6' || planId === 'P7'
    const bloqueAnterior = Math.max(0, Math.ceil(semana / 4) - 2) * 4 + 1
    return {
      ...base,
      ...suave,
      ...(conBase && { planId: 'P4' as const, volverA: planId }),
      semana: conBase ? 1 : bloqueAnterior,
      recalibrar: true,
      mensaje: 'Retomamos desde una base más suave. Mide tus ritmos otra vez.',
    }
  }
  const mensaje = 'Pasó bastante tiempo: responde las preguntas de salud y empezamos de nuevo, más suave.'
  return { ...base, ...suave, planId: UN_NIVEL_MENOS[planId], semana: 1, recalibrar: true, cribadoNuevo: true, mensaje }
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
