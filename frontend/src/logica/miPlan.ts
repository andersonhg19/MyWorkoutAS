/* En qué punto del plan va la persona. Puro: la pantalla lo guarda en el servidor y en el dispositivo. */
import type { Perfil, Sensacion } from '@servicios/casa'

import {
  Ajuste,
  IdPlan,
  LimitesDeUso,
  PerfilDeEntreno,
  SemanaHecha,
  SesionDePlan,
  planDe,
  semanaTrasAusencia,
  sesionDelPlan,
  sesionesDeLaSemana,
  siguienteAjuste,
} from '../planes'

interface Hecha {
  sesion: number
  previstos: number
  minutos: number
  km: number
  diferencia: number
  dolor: number
}
export interface MiPlan {
  id: IdPlan
  semana: number
  hechas: Hecha[]
  historial: SemanaHecha[]
  ajuste: Ajuste
  /** Solo para la primera sesión al volver de un descanso. */
  ajustePrimera?: Ajuste
  /** Último entreno del plan, AAAA-MM-DD. */
  ultima: string
  mensaje?: string
  terminado?: boolean
  revisarSalud?: boolean
}

const SEMANAS_GUARDADAS = 8
/** Menos de esto es una sesión que no se hizo: queda pendiente. */
const PARTE_MINIMA = 0.6
const DIA_MS = 86400000

/** El trote cómodo siempre va por debajo del ritmo de 5 km. */
const troteCreible = ({ ritmoTrotar, ritmo5k }: Perfil['entreno']): number | undefined =>
  ritmoTrotar && ritmo5k ? Math.min(ritmoTrotar, ritmo5k / 1.05) : ritmoTrotar

const DIFERENCIA: Record<Sensacion, number> = { facil: -2, bien: 0, cansancio: 2, dolor: 0 }

export const perfilDeEntreno = (p: Perfil, hoy = new Date()): PerfilDeEntreno => ({
  edad: hoy.getFullYear() - p.nacimiento,
  sexo: p.sexo,
  pesoKg: p.pesoKg,
  alturaCm: p.alturaCm,
  nivel: p.entreno.nivel === 'nada' && p.plan?.terminado ? 'poco' : p.entreno.nivel,
  objetivo: p.entreno.objetivo,
  diasPorSemana: p.diasSemana,
  minutosPorSesion: p.entreno.minutos,
  correPermitido: p.entreno.corre && !p.entreno.cribado.lesion,
  betabloqueante: !!p.entreno.cribado.medicina_pulso,
  embarazo: !!p.entreno.cribado.embarazo,
  ritmoCaminar: p.entreno.ritmoCaminar,
  ritmoTrotar: troteCreible(p.entreno),
  ritmo5k: p.entreno.ritmo5k,
})

export const empezarPlan = (id: IdPlan, hoy: string): MiPlan => ({
  id,
  semana: 1,
  hechas: [],
  historial: [],
  ajuste: {},
  ultima: hoy,
})

/** La primera obligatoria sin hacer; null si la semana está completa. */
export const sesionQueToca = (m: MiPlan, dias: number): number | null =>
  sesionesDeLaSemana(m.id, m.semana, dias).find((s) => !s.opcional && !m.hechas.some((h) => h.sesion === s.sesion))
    ?.sesion ?? null

const menor = (...n: (number | undefined)[]): number | undefined => {
  const hay = n.filter((x): x is number => x !== undefined)
  return hay.length ? Math.min(...hay) : undefined
}

/** `tope`: lo que pone la persona (su tiempo, su salud). Siempre manda el límite más bajo. */
export const proximaSesion = (
  m: MiPlan,
  perfil: PerfilDeEntreno,
  limites: LimitesDeUso,
  tope: Pick<Ajuste, 'maxMinutos' | 'topeZona'> = {},
): SesionDePlan | null => {
  const sesion = m.terminado ? null : sesionQueToca(m, perfil.diasPorSemana)
  if (sesion === null) return null
  const ajuste = { ...m.ajuste, ...(m.hechas.length === 0 ? m.ajustePrimera : undefined) }
  return sesionDelPlan(m.id, m.semana, sesion, perfil, limites, {
    ...ajuste,
    maxMinutos: menor(ajuste.maxMinutos, tope.maxMinutos),
    topeZona: menor(ajuste.topeZona, tope.topeZona) as Ajuste['topeZona'],
  })
}

const promedio = (n: number[]) => n.reduce((a, b) => a + b, 0) / Math.max(1, n.length)

const cerrarSemana = (m: MiPlan): MiPlan => {
  const hecha: SemanaHecha = {
    planId: m.id,
    semana: m.semana,
    minutosPrevistos: m.hechas.reduce((a, h) => a + h.previstos, 0),
    minutosHechos: m.hechas.reduce((a, h) => a + h.minutos, 0),
    diferenciaEsfuerzo: promedio(m.hechas.map((h) => h.diferencia)),
    dolor: Math.max(...m.hechas.map((h) => h.dolor)),
    ritmo: m.ajuste.ritmo ?? 1,
    sesionLargaMin: Math.max(...m.hechas.map((h) => h.minutos)),
    carreraLargaKm: Math.max(...m.hechas.map((h) => h.km)),
  }
  const historial = [...m.historial, hecha].slice(-SEMANAS_GUARDADAS)
  const { accion, semana, mensaje, ritmo, maxMinutos, maxKmCarrera } = siguienteAjuste(historial)
  const ciclo = planDe(m.id).ciclo && semana > planDe(m.id).semanas
  return {
    id: m.id,
    ultima: m.ultima,
    semana: ciclo ? 1 : semana,
    hechas: [],
    historial,
    ajuste: { ritmo, ...(maxMinutos && { maxMinutos }), ...(maxKmCarrera && { maxKmCarrera }) },
    mensaje,
    terminado: accion === 'terminado',
    revisarSalud: accion === 'revisar_salud',
  }
}

/** Sin respuesta cuenta como "bien". Fácil y cansancio = 2 puntos menos o más de esfuerzo; dolor = 5 de 10, que obliga a bajar. */
export const registrar = (
  m: MiPlan,
  s: SesionDePlan,
  hecho: { segundos: number; hoy: string },
  sensacion: Sensacion | undefined,
  dias: number,
): MiPlan => {
  const minutos = hecho.segundos / 60
  const parte = minutos / s.minutosPrevistos
  if (parte < PARTE_MINIMA && sensacion !== 'dolor') return m
  const hecha: Hecha = {
    sesion: s.plan.sesion,
    previstos: s.minutosPrevistos,
    minutos: Math.round(minutos),
    km: Number((s.kmCarrera * Math.min(1, parte)).toFixed(2)),
    diferencia: sensacion ? DIFERENCIA[sensacion] : 0,
    dolor: sensacion === 'dolor' ? 5 : 0,
  }
  const otras = m.hechas.filter((h) => h.sesion !== hecha.sesion)
  const nuevo: MiPlan = { ...m, hechas: [...otras, hecha], ultima: hecho.hoy, mensaje: undefined }
  return sesionQueToca(nuevo, dias) === null ? cerrarSemana(nuevo) : nuevo
}

/** Al volver después de una semana o más, el plan retrocede lo justo. Devuelve el mismo objeto si no hay cambio. */
export const alVolver = (m: MiPlan, hoy: string): MiPlan => {
  const dias = Math.round((Date.parse(hoy) - Date.parse(m.ultima)) / DIA_MS)
  if (dias < 7 || m.terminado) return m
  const ultimaCompletada = [...m.historial].reverse().find((s) => s.planId === m.id)?.semana ?? 0
  const r = semanaTrasAusencia({ planId: m.id, semana: m.semana, ultimaCompletada, dias })
  return {
    ...m,
    id: r.planId,
    semana: r.semana,
    hechas: [],
    ajuste: { ...m.ajuste, ...r.restoDeSemana },
    ajustePrimera: r.primeraSesion,
    ultima: hoy,
    mensaje: r.mensaje,
    revisarSalud: r.cribadoNuevo,
  }
}
