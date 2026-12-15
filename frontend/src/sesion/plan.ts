/* Formato `treadmill-workout/1` y su traducción a tramos planos, recortados a los límites de la persona y la cinta. */
import { Limites, redondearA } from '@cinta'

export type Intencion = 'calentar' | 'caminar' | 'correr' | 'recuperar' | 'enfriar'

export interface PasoFijo {
  type: 'steady'
  duration: number
  speed: number
  incline?: number
  intent: Intencion
  cue?: string
}
export interface PasoRampa {
  type: 'ramp'
  duration: number
  from: { speed: number; incline?: number }
  to: { speed: number; incline?: number }
  intent: Intencion
  cue?: string
}
export interface PasoRepetir {
  type: 'repeat'
  times: number
  steps: Paso[]
}
export type Paso = PasoFijo | PasoRampa | PasoRepetir

export interface Entreno {
  schema: 'treadmill-workout/1'
  id: string
  name: string
  steps: Paso[]
  source: { name: string; license: string; url?: string }
}

export interface Tramo {
  desde: number
  hasta: number
  velocidad: number
  inclinacion: number
  intencion: Intencion
  aviso?: string
  /** El pedazo de una rampa no se anuncia ni cuenta como tramo nuevo. */
  continua: boolean
}

export interface Topes {
  velMax: number
  inclMax: number
}

const PEDAZO_RAMPA_S = 15
const MAX_TRAMOS = 2000

/** Devuelve los tramos y si hubo que recortar algo, para avisarlo antes de empezar. */
export const aplanar = (entreno: Entreno, limites: Limites, topes: Topes): { tramos: Tramo[]; recortado: boolean } => {
  const tramos: Tramo[] = []
  let reloj = 0
  let recortado = false
  const velMax = Math.max(limites.velMin, Math.min(limites.velMax, topes.velMax))
  const inclMax = limites.admiteInclinacion ? Math.max(limites.inclMin, Math.min(limites.inclMax, topes.inclMax)) : 0

  const poner = (s: number, v: number, i: number, intencion: Intencion, aviso?: string, continua = false) => {
    if (!(s > 0) || !Number.isFinite(v) || !Number.isFinite(i)) throw new Error('El entreno tiene un paso no válido')
    if (tramos.length >= MAX_TRAMOS) throw new Error('El entreno tiene demasiados pasos')
    if (v > velMax || i > inclMax) recortado = true
    tramos.push({
      desde: reloj,
      hasta: reloj + s,
      velocidad: redondearA(v, limites.velPaso, limites.velMin, velMax),
      inclinacion: limites.admiteInclinacion ? redondearA(i, limites.inclPaso, limites.inclMin, inclMax) : 0,
      intencion,
      aviso,
      continua,
    })
    reloj += s
  }

  const recorrer = (pasos: Paso[]) => {
    for (const p of pasos) {
      if (p.type === 'steady') poner(p.duration, p.speed, p.incline ?? 0, p.intent, p.cue)
      else if (p.type === 'repeat') {
        for (let n = 0; n < p.times; n += 1) recorrer(p.steps)
      } else {
        const trozos = Math.max(2, Math.ceil(p.duration / PEDAZO_RAMPA_S))
        const entre = (a: number, b: number, k: number) => a + ((b - a) * k) / (trozos - 1)
        for (let k = 0; k < trozos; k += 1) {
          poner(
            p.duration / trozos,
            entre(p.from.speed, p.to.speed, k),
            entre(p.from.incline ?? 0, p.to.incline ?? 0, k),
            p.intent,
            k === 0 ? p.cue : undefined,
            k > 0,
          )
        }
      }
    }
  }
  recorrer(entreno.steps)
  if (tramos.length === 0) throw new Error('El entreno está vacío')
  return { tramos, recortado }
}

export const duracionDe = (tramos: Tramo[]): number => tramos[tramos.length - 1]?.hasta ?? 0
