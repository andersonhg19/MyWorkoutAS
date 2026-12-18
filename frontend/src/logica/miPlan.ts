/* En qué punto del plan va la persona. Puro: la pantalla lo guarda en el servidor y en el dispositivo. */
import type { Perfil, Sensacion } from '@servicios/casa'
import type { Paso } from '@sesion'
import { metDe } from '@sesion/acsm'

import {
  Ajuste,
  EstadoPlan,
  Hecha,
  IdPlan,
  LimitesDeUso,
  NivelPlan,
  PerfilDeEntreno,
  SemanaHecha,
  SesionDePlan,
  empezarEstado,
  leerEstadoPlan,
  planDe,
  semanaTrasAusencia,
  sesionDelPlan,
  sesionesDeLaSemana,
  siguienteAjuste,
} from '../planes'
import {
  Rapido,
  Retoques,
  ajusteRapido,
  aplicarCambios,
  claveSesion,
  podar,
  rapidoDeHoy,
  suavizarCuesta,
} from './retoques'

/** El estado del plan (id, nivel, semana, hechas, última) más lo que la app necesita para seguirlo. */
export interface MiPlan extends EstadoPlan {
  historial: SemanaHecha[]
  ajuste: Ajuste
  /** Solo para la primera sesión al volver de un descanso. */
  ajustePrimera?: Ajuste
  mensaje?: string
  terminado?: boolean
  revisarSalud?: boolean
  /** Lo que la persona cambió a mano en sus sesiones y el ajuste rápido de hoy. */
  retoques?: Retoques
}

/** Una sesión del plan con los cambios de la persona encima. */
export type SesionRetocada = SesionDePlan & {
  retoque?: { cambios: number; descartados: number; topados: number; rapido?: Rapido }
}

export const duracionPasos = (pasos: Paso[]): number =>
  pasos.reduce((a, p) => a + (p.type === 'repeat' ? p.times * duracionPasos(p.steps) : p.duration), 0)

/** Un tramo editado nunca pasa los MET del nivel: se baja la velocidad hasta que quepa y se avisa. */
const bajoElTope = (pasos: Paso[], tope: number): { pasos: Paso[]; topados: number } => {
  let topados = 0
  const caber = (v: number, i: number) => {
    let x = v
    while (x > 1 && metDe(x, i) > tope) x = Number((x - 0.1).toFixed(1))
    if (x !== v) topados += 1
    return x
  }
  const recorrer = (ps: Paso[]): Paso[] =>
    ps.map((p) => {
      if (p.type === 'repeat') return { ...p, steps: recorrer(p.steps) }
      if (p.type === 'steady') return { ...p, speed: caber(p.speed, p.incline ?? 0) }
      return { ...p, to: { ...p.to, speed: caber(p.to.speed, p.to.incline ?? 0) } }
    })
  return { pasos: recorrer(pasos), topados }
}

/** La sesión tal como la hará la persona: el plan, su ajuste rápido de hoy (si es hoy) y sus cambios a mano. */
export const sesionRetocada = (
  m: MiPlan,
  semana: number,
  sesion: number,
  perfil: PerfilDeEntreno,
  limites: LimitesDeUso,
  ajuste: Ajuste = {},
  hoy?: string,
): SesionRetocada => {
  const rapido = hoy && semana === m.semana ? rapidoDeHoy(m.retoques, hoy) : undefined
  const base = sesionDelPlan(m.id, m.nivel, semana, sesion, perfil, limites, ajusteRapido(ajuste, rapido))
  const cambios = m.retoques?.e?.[claveSesion(semana, sesion)] ?? []
  if (!cambios.length && !rapido) return base
  const { entreno, descartados } = aplicarCambios(base, cambios)
  const suave = rapido?.k === 'cansado' ? suavizarCuesta(entreno) : entreno
  const { pasos, topados } = cambios.length ? bajoElTope(suave.steps, base.topeMet) : { pasos: suave.steps, topados: 0 }
  const antes = duracionPasos(base.steps)
  return {
    ...suave,
    steps: pasos,
    minutosPrevistos: antes ? (base.minutosPrevistos * duracionPasos(pasos)) / antes : base.minutosPrevistos,
    retoque: { cambios: cambios.length, descartados, topados, rapido: rapido?.k },
  }
}

const SEMANAS_GUARDADAS = 8
/** Menos de esto es una sesión que no se hizo: queda pendiente. */
const PARTE_MINIMA = 0.6
const DIA_MS = 86400000

/** El trote cómodo siempre va por debajo del ritmo de 5 km. */
const troteCreible = ({ ritmoTrotar, ritmo5k }: Perfil['entreno']): number | undefined =>
  ritmoTrotar && ritmo5k ? Math.min(ritmoTrotar, ritmo5k / 1.05) : ritmoTrotar

const DIFERENCIA: Record<Sensacion, number> = { facil: -2, bien: 0, cansancio: 2, dolor: 0 }

/** Un plan guardado con un id que ya no existe (P1…P20) o roto cuenta como «sin plan». */
export const miPlanValido = (x: MiPlan | null | undefined): MiPlan | null => {
  const m = leerEstadoPlan(x)
  return m && { ...m, historial: Array.isArray(m.historial) ? m.historial : [], ajuste: m.ajuste ?? {} }
}

/** Solo lo que necesita el generador. Lo que la persona dijo que busca o cuánto se mueve no elige el plan. */
export const perfilDeEntreno = (p: Perfil, hoy = new Date()): PerfilDeEntreno => ({
  edad: hoy.getFullYear() - p.nacimiento,
  sexo: p.sexo,
  pesoKg: p.pesoKg,
  alturaCm: p.alturaCm,
  diasPorSemana: p.diasSemana,
  minutosPorSesion: p.entreno.minutos,
  correPermitido: !p.entreno.cribado.lesion,
  betabloqueante: !!p.entreno.cribado.medicina_pulso,
  embarazo: !!p.entreno.cribado.embarazo,
  ritmoCaminar: p.entreno.ritmoCaminar,
  ritmoTrotar: troteCreible(p.entreno),
  ritmo5k: p.entreno.ritmo5k,
})

export const empezarPlan = (id: IdPlan, nivel: NivelPlan, hoy: string): MiPlan => ({
  ...empezarEstado(id, nivel, hoy),
  historial: [],
  ajuste: {},
})

/** La primera obligatoria sin hacer; null si la semana está completa. */
export const sesionQueToca = (m: MiPlan, dias: number): number | null =>
  sesionesDeLaSemana(m.id, m.nivel, m.semana, dias).find(
    (s) => !s.opcional && !m.hechas.some((h) => h.sesion === s.sesion),
  )?.sesion ?? null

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
  hoy?: string,
): SesionRetocada | null => {
  const sesion = m.terminado ? null : sesionQueToca(m, perfil.diasPorSemana)
  if (sesion === null) return null
  const ajuste = { ...m.ajuste, ...(m.hechas.length === 0 ? m.ajustePrimera : undefined) }
  return sesionRetocada(
    m,
    m.semana,
    sesion,
    perfil,
    limites,
    {
      ...ajuste,
      maxMinutos: menor(ajuste.maxMinutos, tope.maxMinutos),
      topeZona: menor(ajuste.topeZona, tope.topeZona) as Ajuste['topeZona'],
    },
    hoy,
  )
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
    inclExtra: m.ajuste.inclExtra ?? 0,
    sesionLargaMin: Math.max(...m.hechas.map((h) => h.minutos)),
    carreraLargaKm: Math.max(...m.hechas.map((h) => h.km)),
  }
  const historial = [...m.historial, hecha].slice(-SEMANAS_GUARDADAS)
  const { accion, semana, mensaje, ritmo, inclExtra, maxMinutos, maxKmCarrera } = siguienteAjuste(historial)
  const ciclo = planDe(m.id).ciclo && semana > planDe(m.id).semanas
  return {
    id: m.id,
    nivel: m.nivel,
    ultima: m.ultima,
    semana: ciclo ? 1 : semana,
    hechas: [],
    historial,
    ajuste: {
      ritmo,
      ...(inclExtra > 0 && { inclExtra }),
      ...(maxMinutos && { maxMinutos }),
      ...(maxKmCarrera && { maxKmCarrera }),
    },
    mensaje,
    retoques: podar(m.retoques, ciclo ? 1 : semana, m.ultima),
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
  const r = semanaTrasAusencia({ planId: m.id, nivel: m.nivel, semana: m.semana, ultimaCompletada, dias })
  return {
    ...m,
    id: r.planId,
    nivel: r.nivel,
    semana: r.semana,
    hechas: [],
    ajuste: { ...m.ajuste, ...r.restoDeSemana },
    ajustePrimera: r.primeraSesion,
    ultima: hoy,
    mensaje: r.mensaje,
    revisarSalud: r.cribadoNuevo,
  }
}
