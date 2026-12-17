/* Lee la notación compacta de las tablas: "4x(3' 75C 4% Z2 + 2' 85C 0% Z1)".
   minutos' %ritmo+referencia inclinación% zona. C = caminar vivo, T = trote suave, V = ritmo de 5 km.
   Una `x` repite todo el grupo; `?` delante = sesión opcional; `5km` = prueba de 5 km. */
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

/* Para escribir las tablas sin errores de tipeo. */
export const tramo = (min: number, pct: number, ref: Referencia, incl: number, zona: Zona): string =>
  `${min}' ${pct}${ref} ${incl}% Z${zona}`
export const serie = (veces: number, ...bloques: string[]): string => `${veces}x(${bloques.join(' + ')})`
export const seguidos = (...bloques: string[]): string => bloques.join(' + ')
export const opcional = (texto: string): string => `?${texto}`
/** Una fila por semana, con lo que devuelva `f` para la semana (empieza en 1). */
export const porSemana = (semanas: number, f: (semana: number) => string[]): string[][] =>
  Array.from({ length: semanas }, (_, i) => f(i + 1))
