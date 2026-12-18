/* Qué le conviene hoy a esta persona: junta su perfil, las preguntas de salud y el punto del plan en que va. */
import { LIMITES_PRUDENTES, Limites } from '@cinta'
import type { Perfil } from '@servicios/casa'
import type { Topes } from '@sesion'

import { LimitesDeUso, NivelPlan, Plan, Zona, evaluarCribado, planSiguiente, sugerirPlanes } from '../planes'
import { MiPlan, SesionRetocada, alVolver, empezarPlan, miPlanValido, perfilDeEntreno, proximaSesion } from './miPlan'

export type Propuesta =
  | { tipo: 'consulta'; motivos: string[] }
  | { tipo: 'recomendado'; plan: Plan; nivel: NivelPlan; razones: string[]; nuevo: MiPlan; mensaje?: string }
  | { tipo: 'sesion'; sesion: SesionRetocada; miPlan: MiPlan; mensaje?: string }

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
  const guardado = miPlanValido(perfil.plan)
  const plan = guardado ? alVolver(guardado, hoy) : null
  if (cribado.resultado === 'consulta') return { tipo: 'consulta', motivos: cribado.motivos }
  if (plan?.revisarSalud) return { tipo: 'consulta', motivos: [plan.mensaje ?? 'Toca responder otra vez'] }
  if (plan && !plan.terminado) {
    const sesion = proximaSesion(
      plan,
      persona,
      limitesDeUso(topes, cinta),
      {
        maxMinutos: persona.minutosPorSesion,
        topeZona: topeDeSalud(perfil),
      },
      hoy,
    )
    if (sesion) return { tipo: 'sesion', sesion, miPlan: plan, mensaje: plan.mensaje }
  }
  /* Sin plan, la sugerencia general (salud, principiante); al terminar uno, su paso siguiente. La persona elige
     otro en Planes cuando quiera. */
  const datos = { sexo: persona.sexo, cribado, edad: persona.edad, embarazo: persona.embarazo }
  const siguiente = plan?.terminado ? planSiguiente(plan.id, plan.nivel, datos) : null
  const r = siguiente ?? sugerirPlanes(datos).recomendado
  if (!r) return { tipo: 'consulta', motivos: [sugerirPlanes(datos).porque] }
  return {
    tipo: 'recomendado',
    plan: r.plan,
    nivel: r.nivel,
    razones: r.porque.slice(0, 1),
    nuevo: empezarPlan(r.plan.id, r.nivel, hoy),
    mensaje: plan?.terminado ? plan.mensaje : undefined,
  }
}
