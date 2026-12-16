/* Entreno libre con meta: tiempo, distancia, calorías o pasos. Los pasos son una estimación por la zancada. */
import type { Muestra } from '@sesion'

export type TipoMeta = 'min' | 'km' | 'kcal' | 'pasos'
export interface Meta {
  tipo: TipoMeta
  valor: number
}

/** Valores para elegir rápido, de menos a más. */
export const OPCIONES_META: Record<TipoMeta, number[]> = {
  min: [15, 20, 30, 45, 60],
  km: [1, 2, 3, 5, 8],
  kcal: [100, 200, 300, 400, 500],
  pasos: [2000, 3000, 5000, 7000, 10000],
}

/** Trotando la zancada es más larga. Caminando ≈ 0,415 × la estatura. */
const TROTE_KMH = 7
export const zancadaM = (alturaCm: number, kmh: number): number => (alturaCm / 100) * (kmh >= TROTE_KMH ? 0.65 : 0.415)

/** Suma tramo a tramo con la velocidad de cada muestra; el último va hasta `segundos`. */
export const pasosDe = (muestras: readonly Muestra[], alturaCm: number, segundos?: number): number => {
  let pasos = 0
  muestras.forEach((m, n) => {
    const hasta = muestras[n + 1]?.s ?? segundos ?? m.s
    const dt = Math.max(0, hasta - m.s)
    if (m.v > 0) pasos += (dt * (m.v / 3.6)) / zancadaM(alturaCm, m.v)
  })
  return Math.round(pasos)
}

export interface Avance {
  segundos: number
  distanciaM: number
  kcal: number
  pasos: number
}

export const hechoDe = (tipo: TipoMeta, a: Avance): number =>
  tipo === 'min' ? a.segundos / 60 : tipo === 'km' ? a.distanciaM / 1000 : tipo === 'kcal' ? a.kcal : a.pasos

/** De 0 a 1. */
export const parteDe = (meta: Meta, a: Avance): number => Math.min(1, Math.max(0, hechoDe(meta.tipo, a) / meta.valor))

export const UNIDAD_META: Record<TipoMeta, string> = { min: 'min', km: 'km', kcal: 'kcal', pasos: 'pasos' }

export const textoMeta = (m: Meta): string =>
  `${m.tipo === 'pasos' ? m.valor.toLocaleString('es-CO') : m.valor} ${UNIDAD_META[m.tipo]}`
