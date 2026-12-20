/* Metas de cada día (los anillos) y de la semana. Quien no pone las suyas empieza con unas de partida, que da el
   servidor. Un día cuenta para la racha cuando se cierran todos sus anillos. Nada se da por cumplido sin medirlo:
   los minutos, la distancia y las kcal son los de la caminadora (o de una rutina que la persona confirmó).
   Rangos: OMS 2020 / ACSM (150-300 min por semana; más para bajar de peso), con un máximo absoluto por seguridad. */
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
  pasos: { min: 1000, aviso: 10000, max: 20000, paso: 500, propuesta: 4000, unidad: '', estimada: true },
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
  minutos: 'Minutos de entreno',
  kcal: 'Calorías',
  pasos: 'Pasos',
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
export const NADA: Totales = { minutos: 0, kcal: 0, pasos: 0, km: 0 }

const ORDEN: Metrica[] = ['minutos', 'kcal', 'pasos', 'km']
/** Si solo hay metas de caminadora y hoy hizo otra cosa. La misma del servidor. */
const MINUTOS_SIN_CINTA = 20

export interface AnilloDeMeta {
  metrica: Metrica
  hecho: number
  meta: number
  /** De 0 a 1. */
  parte: number
}

/** Los anillos de un día. En un día de fuerza o de rutina no se piden pasos ni distancia: ahí nadie los mide. */
export const anillosDe = (metas: Metas | undefined, h: Totales): AnilloDeMeta[] => {
  const deFuera = h.minutos > 0 && h.km === 0
  const pide = (m: Metrica) =>
    !(
      (m === 'km' && deFuera) ||
      (m === 'pasos' && h.minutos > 0 && h.pasos === 0) ||
      (m === 'kcal' && h.minutos > 0 && h.kcal === 0)
    )
  const uno = (metrica: Metrica, meta: number) => ({
    metrica,
    hecho: h[metrica],
    meta,
    parte: Math.min(1, h[metrica] / meta),
  })
  const lista = ORDEN.flatMap((m) => {
    const meta = metas?.[CLAVE[m]]
    return meta && pide(m) ? [uno(m, meta)] : []
  })
  return lista.length || h.minutos === 0 ? lista : [uno('minutos', MINUTOS_SIN_CINTA)]
}

/** Como las manda el servidor, en la forma del perfil. */
export const metasDe = (m: Partial<Record<Metrica, number | null>> | undefined): Metas => ({
  ...(m?.minutos ? { minutosDia: m.minutos } : {}),
  ...(m?.kcal ? { kcalDia: m.kcal } : {}),
  ...(m?.pasos ? { pasosDia: m.pasos } : {}),
  ...(m?.km ? { kmDia: m.km } : {}),
})

export const formatear = (m: Metrica, v: number): string =>
  m === 'pasos' ? aMiles(v) : m === 'km' ? String(Math.round(v * 10) / 10) : String(v)
