/* Lee la notación compacta de las tablas: "4x(3' 75C 4% Z2 + 2' 85C 0% Z1)". */
import type { Zona } from './tipos'

export type Referencia = 'C' | 'T' | 'V'

export interface Bloque {
  min: number
  pct: number
  ref: Referencia
  incl: number
  zona: Zona
}

export interface Dosis {
  veces: number
  bloques: Bloque[]
  opcional: boolean
  prueba5k: boolean
}

const BLOQUE = /([\d.]+)' (\d+)([CTV]) (\d+)% Z([1-5])/g

export const leerBloques = (texto: string): Bloque[] =>
  [...texto.matchAll(BLOQUE)].map((m) => ({
    min: Number(m[1]),
    pct: Number(m[2]),
    ref: m[3] as Referencia,
    incl: Number(m[4]),
    zona: Number(m[5]) as Zona,
  }))

export const leerDosis = (texto: string): Dosis => ({
  veces: Number(/(\d+)x/.exec(texto)?.[1] ?? 1),
  bloques: leerBloques(texto),
  opcional: texto.startsWith('?'),
  prueba5k: texto === '5km',
})
