/* El estado del plan que se guarda en el perfil. Lo que llega del servidor o del dispositivo se revisa: un id que no
   existe (por ejemplo, P1…P20 de la versión anterior) o datos rotos cuentan como «sin plan». */
import { esIdPlan, planDe } from './catalogo'
import type { EstadoPlan, IdPlan, NivelPlan } from './tipos'

const esObjeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null

export const empezarEstado = (id: IdPlan, nivel: NivelPlan, hoy: string): EstadoPlan => {
  const plan = planDe(id)
  if (!plan.niveles.includes(nivel)) throw new RangeError(`El plan ${id} no tiene nivel ${nivel}`)
  return { id, nivel, semana: 1, hechas: [], ultima: hoy }
}

/** Devuelve el mismo objeto si es válido, con sus campos extra; null si no lo es. */
export const leerEstadoPlan = <T extends object>(x: T | null | undefined): (T & EstadoPlan) | null => {
  if (!esObjeto(x) || !esIdPlan(x.id)) return null
  const plan = planDe(x.id)
  const nivel = x.nivel as NivelPlan
  const semana = x.semana
  if (!plan.niveles.includes(nivel)) return null
  if (typeof semana !== 'number' || !Number.isInteger(semana) || semana < 1) return null
  if (!plan.ciclo && semana > plan.semanas) return null
  if (!Array.isArray(x.hechas) || typeof x.ultima !== 'string') return null
  return x as T & EstadoPlan
}
