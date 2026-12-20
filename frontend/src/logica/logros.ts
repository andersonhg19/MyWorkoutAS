/* Logros con niveles, como los premios de Apple Fitness: cada familia tiene escalones y se ve el próximo. */
import type { Ayuno, MiSemana, SesionServidor } from '@servicios/casa'

import type { Medida } from './cuerpo'

export type Forma = 'circulo' | 'hexagono' | 'escudo' | 'octogono'

export interface Familia {
  id: string
  titulo: string
  /** "{n} entrenos": se cambia {n} por el escalón. */
  rotulo: string
  unidad: string
  forma: Forma
  colores: [string, string]
  escalones: number[]
}

export interface Logro {
  familia: Familia
  /** Cuánto llevas. */
  valor: number
  /** El último escalón alcanzado, o null si aún ninguno. */
  logrado: number | null
  /** El siguiente, o null si ya los tienes todos. */
  siguiente: number | null
  /** 0 a 1 hacia el siguiente. */
  parte: number
}

export const FAMILIAS: Familia[] = [
  {
    id: 'entrenos',
    titulo: 'Entrenos',
    rotulo: '{n} entrenos',
    unidad: '',
    forma: 'circulo',
    colores: ['#C6FF3D', '#22D88B'],
    escalones: [1, 10, 25, 50, 100, 200],
  },
  {
    id: 'km',
    titulo: 'Kilómetros',
    rotulo: '{n} km',
    unidad: 'km',
    forma: 'hexagono',
    colores: ['#5CF5F5', '#1E8FEF'],
    escalones: [5, 25, 50, 100, 250, 500],
  },
  {
    id: 'kcal',
    titulo: 'Calorías',
    rotulo: '{n} kcal',
    unidad: 'kcal',
    forma: 'octogono',
    colores: ['#FF8A5C', '#FA114F'],
    escalones: [1000, 5000, 10000, 25000, 50000],
  },
  {
    id: 'racha',
    titulo: 'Racha',
    rotulo: '{n} días de racha',
    unidad: 'días',
    forma: 'escudo',
    colores: ['#FFD25C', '#FF8A00'],
    escalones: [3, 7, 14, 30, 60, 100, 200, 365],
  },
  {
    id: 'semanas',
    titulo: 'Semanas cumplidas',
    rotulo: '{n} semanas',
    unidad: 'sem',
    forma: 'circulo',
    colores: ['#B69CFF', '#6A4CFF'],
    escalones: [4, 12, 26, 52],
  },
  {
    id: 'ayunos',
    titulo: 'Ayunos',
    rotulo: '{n} ayunos completos',
    unidad: '',
    forma: 'hexagono',
    colores: ['#FFE08A', '#22D88B'],
    escalones: [1, 7, 30, 100],
  },
  {
    id: 'peso',
    titulo: 'Peso bajado',
    rotulo: '{n} kg menos',
    unidad: 'kg',
    forma: 'escudo',
    colores: ['#C6FF3D', '#1EC8EF'],
    escalones: [1, 3, 5, 10, 15, 20],
  },
]

export interface Datos {
  sesiones: readonly SesionServidor[]
  semana?: MiSemana
  ayunos?: readonly Ayuno[]
  medidas?: readonly Medida[]
}

const horas = (a: Ayuno) => (a.fin ? (Date.parse(a.fin) - Date.parse(a.inicio)) / 3_600_000 : 0)

export const valoresDe = (d: Datos): Record<string, number> => {
  const pesos = (d.medidas ?? []).filter((m) => m.pesoKg).sort((a, b) => a.fecha.localeCompare(b.fecha))
  const bajado = pesos.length > 1 ? (pesos[0].pesoKg ?? 0) - (pesos[pesos.length - 1].pesoKg ?? 0) : 0
  return {
    entrenos: d.sesiones.length,
    km: Math.floor(d.sesiones.reduce((s, x) => s + x.distanciaM, 0) / 1000),
    kcal: Math.round(d.sesiones.reduce((s, x) => s + x.kcal, 0)),
    racha: d.semana?.rachaDias?.mejor ?? 0,
    semanas: d.semana?.racha.cumplidas ?? 0,
    ayunos: (d.ayunos ?? []).filter((a) => a.fin && horas(a) >= a.metaHoras).length,
    peso: Math.max(0, Math.floor(bajado)),
  }
}

export const logrosDe = (d: Datos): Logro[] => {
  const v = valoresDe(d)
  return FAMILIAS.map((familia) => {
    const valor = v[familia.id] ?? 0
    const hechos = familia.escalones.filter((e) => valor >= e)
    const logrado = hechos.length ? hechos[hechos.length - 1] : null
    const siguiente = familia.escalones.find((e) => valor < e) ?? null
    const desde = logrado ?? 0
    const parte = siguiente === null ? 1 : (valor - desde) / (siguiente - desde)
    return { familia, valor, logrado, siguiente, parte: Math.max(0, Math.min(1, parte)) }
  })
}

/** Cuántas medallas tienes en total (cada escalón cuenta una). */
export const medallasDe = (l: readonly Logro[]): number =>
  l.reduce((s, x) => s + x.familia.escalones.filter((e) => x.valor >= e).length, 0)

/** Las que ya ganó, como las guarda el servidor: familia y escalón. Cada una vale un protector de racha. */
export const idsDeMedallas = (d: Datos): string[] =>
  logrosDe(d).flatMap((l) => l.familia.escalones.filter((e) => l.valor >= e).map((e) => `${l.familia.id}-${e}`))

/** "1 k" para los miles, para que quepa dentro de la medalla. */
export const corto = (n: number): string =>
  n >= 1000 ? `${n / 1000 >= 10 ? Math.round(n / 1000) : Math.round(n / 100) / 10} k` : String(n)

/** Las que se ganaron entre dos miradas: lo que se celebra al terminar un entreno. */
export const medallasNuevas = (antes: Datos, ahora: Datos): Logro[] => {
  const previo = new Map(logrosDe(antes).map((l) => [l.familia.id, l.logrado ?? 0]))
  return logrosDe(ahora).filter((l) => (l.logrado ?? 0) > (previo.get(l.familia.id) ?? 0))
}
