/* Entreno libre con meta: tiempo, distancia, calorías o pasos. Los pasos son una estimación por cadencia. */
import type { Muestra } from '@sesion'
import { cadenciaDe } from '@sesion/acsm'

import { aMiles } from './formato'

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

/** Suma tramo a tramo con la cadencia estimada para la velocidad y la estatura; el último va hasta `segundos`. */
export const pasosDe = (muestras: readonly Muestra[], alturaCm: number, segundos?: number): number => {
  let pasos = 0
  muestras.forEach((m, n) => {
    const hasta = muestras[n + 1]?.s ?? segundos ?? m.s
    const dt = Math.max(0, hasta - m.s)
    if (m.v > 0) pasos += (cadenciaDe(m.v, alturaCm) * dt) / 60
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

export const textoMeta = (m: Meta): string => `${m.tipo === 'pasos' ? aMiles(m.valor) : m.valor} ${UNIDAD_META[m.tipo]}`
