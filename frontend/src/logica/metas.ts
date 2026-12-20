/* Metas que pone la persona, como en FitShow: minutos activos, kcal activas, pasos y distancia por día, y minutos
   por semana. Nada se da por cumplido sin medirlo: minutos y distancia salen de la cinta (o de una rutina que la
   persona confirmó); kcal y pasos son estimaciones y van con "≈".
   Rangos: OMS 2020 / ACSM (150-300 min por semana; más para bajar de peso), con un máximo absoluto por seguridad. */
import type { SesionServidor } from '@servicios/casa'

import { aMiles } from './formato'

export type Metrica = 'minutos' | 'kcal' | 'pasos' | 'km'

export interface Metas {
  minutosDia?: number
  kcalDia?: number
  pasosDia?: number
  kmDia?: number
  minutosSemana?: number
}

export interface Rango {
  min: number
  /** Más allá se avisa, sin prohibir. */
  aviso: number
  max: number
  paso: number
  /** Lo que se propone al activar la meta: la persona lo cambia. */
  propuesta: number
  unidad: string
  estimada: boolean
}

export const RANGOS: Record<Metrica | 'semana', Rango> = {
  minutos: { min: 10, aviso: 60, max: 120, paso: 5, propuesta: 30, unidad: 'min', estimada: false },
  kcal: { min: 50, aviso: 600, max: 1000, paso: 25, propuesta: 200, unidad: 'kcal', estimada: true },
  pasos: { min: 1000, aviso: 10000, max: 20000, paso: 500, propuesta: 4000, unidad: 'pasos', estimada: true },
  km: { min: 0.5, aviso: 8, max: 15, paso: 0.5, propuesta: 3, unidad: 'km', estimada: false },
  semana: { min: 60, aviso: 300, max: 420, paso: 10, propuesta: 150, unidad: 'min', estimada: false },
}

export const CLAVE: Record<Metrica, keyof Metas> = {
  minutos: 'minutosDia',
  kcal: 'kcalDia',
  pasos: 'pasosDia',
  km: 'kmDia',
}

export const NOMBRE_METRICA: Record<Metrica, string> = {
  minutos: 'Minutos activos',
  kcal: 'Calorías activas',
  pasos: 'Pasos en la cinta',
  km: 'Distancia',
}

export const acotar = (r: Rango, v: number): number => Math.round(Math.min(r.max, Math.max(r.min, v)) / r.paso) * r.paso

export const avisoDe = (r: Rango, v: number): string | null =>
  v > r.aviso ? 'Es mucho más de lo habitual: sube poco a poco para no lesionarte.' : null

export interface Totales {
  minutos: number
  kcal: number
  pasos: number
  km: number
}

/** Lo de un día: minutos activos (o todos, en entrenos viejos), kcal activas, pasos estimados y km. */
export const totalesDelDia = (sesiones: readonly SesionServidor[], dia: string): Totales => {
  const delDia = sesiones.filter((s) => s.dia === dia)
  const suma = (f: (s: SesionServidor) => number) => delDia.reduce((a, s) => a + f(s), 0)
  return {
    minutos: Math.floor(suma((s) => s.segundosActivos ?? s.segundos) / 60),
    kcal: Math.round(suma((s) => s.kcal)),
    pasos: Math.round(suma((s) => s.pasos ?? 0)),
    km: Math.round(suma((s) => s.distanciaM) / 100) / 10,
  }
}

/** De 0 a 1; null si la persona no puso esa meta. */
export const parteDeMeta = (metas: Metas | undefined, m: Metrica, t: Totales): number | null => {
  const meta = metas?.[CLAVE[m]]
  return meta ? Math.min(1, t[m] / meta) : null
}

export const formatear = (m: Metrica, v: number): string =>
  m === 'pasos' ? aMiles(v) : m === 'km' ? String(Math.round(v * 10) / 10) : String(v)
