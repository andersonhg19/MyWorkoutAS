/* Qué le conviene hoy a esta persona: junta su perfil, las preguntas de salud y el punto del plan en que va. */
import { LIMITES_PRUDENTES, Limites } from '@cinta'
import type { Perfil } from '@servicios/casa'
import type { Topes } from '@sesion'

import { LimitesDeUso, Plan, SesionDePlan, Zona, evaluarCribado, planDe, recomendarPlan } from '../planes'
import { MiPlan, alVolver, empezarPlan, perfilDeEntreno, proximaSesion } from './miPlan'

export type Propuesta =
  | { tipo: 'consulta'; motivos: string[] }
  | { tipo: 'recomendado'; plan: Plan; razones: string[]; nuevo: MiPlan; mensaje?: string }
  | { tipo: 'sesion'; sesion: SesionDePlan; miPlan: MiPlan; mensaje?: string }

export const limitesDeUso = (topes: Topes, cinta: Limites | undefined): LimitesDeUso => ({
  velMin: cinta?.velMin ?? LIMITES_PRUDENTES.velMin,
  velMax: Math.min(topes.velMax, cinta?.velMax ?? Infinity),
  inclMax: cinta && !cinta.admiteInclinacion ? 0 : Math.min(topes.inclMax, cinta?.inclMax ?? Infinity),
})

/** Cuánto se puede apretar según las preguntas de salud. */
export const topeDeSalud = (perfil: Perfil): Zona | undefined => {
  const r = evaluarCribado(perfil.entreno.cribado)
  if (r.resultado === 'solo_suave') return 2
  return r.restricciones?.includes('sin_fuerte') ? 3 : undefined
}

export const propuestaDe = (perfil: Perfil, topes: Topes, cinta: Limites | undefined, hoy: string): Propuesta => {
  const persona = perfilDeEntreno(perfil)
  const cribado = evaluarCribado(perfil.entreno.cribado)
  const plan = perfil.plan ? alVolver(perfil.plan, hoy) : null
  if (cribado.resultado === 'consulta') return { tipo: 'consulta', motivos: cribado.motivos }
  if (plan?.revisarSalud) return { tipo: 'consulta', motivos: [plan.mensaje ?? 'Toca responder otra vez'] }
  if (plan && !plan.terminado) {
    const sesion = proximaSesion(plan, persona, limitesDeUso(topes, cinta), {
      maxMinutos: persona.minutosPorSesion,
      topeZona: topeDeSalud(perfil),
    })
    if (sesion) return { tipo: 'sesion', sesion, miPlan: plan, mensaje: plan.mensaje }
  }
  const r = recomendarPlan(persona, cribado, plan?.terminado ? plan.id : undefined)
  if (!r.planId) return { tipo: 'consulta', motivos: r.razones }
  return {
    tipo: 'recomendado',
    plan: planDe(r.planId),
    razones: r.razones,
    nuevo: empezarPlan(r.planId, hoy),
    mensaje: plan?.terminado ? plan.mensaje : undefined,
  }
}
