import { filaDe, tablaDe } from './catalogo'
import { Dosis, leerDosis } from './notacion'
import type { IdPlan, NivelPlan } from './tipos'

export interface SesionDeSemana {
  sesion: number
  opcional: boolean
  /** Nunca dos fuertes en días seguidos. */
  fuerte: boolean
}

interface Candidata extends SesionDeSemana {
  minutos: number
  zona: number
}

const MIN_PRUEBA = 31.5

const candidata = (d: Dosis, i: number): Candidata => {
  const zona = d.prueba5k ? 4 : Math.max(...d.bloques.map((b) => b.zona))
  const minutos = d.prueba5k ? MIN_PRUEBA : d.veces * d.bloques.reduce((s, b) => s + b.min, 0)
  return { sesion: i + 1, opcional: d.opcional, fuerte: zona >= 3, minutos, zona }
}

/** Menor = se quita antes: opcionales, luego fáciles, luego la fuerte más suave. La larga se conserva. */
const valor = (s: Candidata, larga: Candidata): number => {
  if (s.opcional) return 0
  if (s === larga) return 100
  return s.zona * 10 + s.minutos / 100
}

const intercalar = (sesiones: Candidata[]): Candidata[] => {
  const quedan = [...sesiones]
  const orden: Candidata[] = []
  while (quedan.length) {
    const anterior = orden[orden.length - 1]
    const masFuertes = quedan.filter((s) => s.fuerte).length * 2 > quedan.length
    const i = quedan.findIndex((s) => (anterior?.fuerte ? !s.fuerte : !masFuertes || s.fuerte))
    orden.push(...quedan.splice(Math.max(0, i), 1))
  }
  return orden
}

/** Qué sesiones hacer según los días disponibles y en qué orden. Quitar sesiones también quita progreso. */
export const sesionesDeLaSemana = (
  planId: IdPlan,
  nivel: NivelPlan,
  semana: number,
  dias: number,
): SesionDeSemana[] => {
  const todas = tablaDe(planId, nivel)[filaDe(planId, semana)].map(leerDosis).map(candidata)
  const larga = todas.filter((s) => !s.opcional).reduce((a, b) => (b.minutos >= a.minutos ? b : a))
  const elegidas = [...todas].sort((a, b) => valor(b, larga) - valor(a, larga)).slice(0, Math.max(1, dias))
  return intercalar(todas.filter((s) => elegidas.includes(s))).map(({ sesion, opcional, fuerte }) => ({
    sesion,
    opcional,
    fuerte,
  }))
}
