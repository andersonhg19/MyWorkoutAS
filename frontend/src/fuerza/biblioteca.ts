/*
 * Biblioteca de ejercicios de fuerza para casa y gimnasio: pierna y glúteo, tren superior y core.
 *
 * Cada ejercicio trae su patrón de movimiento (lo que pide cada hueco de un programa), sus músculos, los
 * implementos que admite, en qué lugar se puede hacer, su dificultad, cuánto carga la rodilla, el MET del
 * Compendio 2024, la técnica paso a paso (textos propios), sus peldaños de regresión y progresión y,
 * si existe una foto honesta, la referencia a free-exercise-db (dominio público).
 */
import { CORE } from './biblioteca/core'
import { PIERNA_GLUTEO } from './biblioteca/pierna'
import { TREN_SUPERIOR } from './biblioteca/superior'
import type { Ejercicio, Implemento, Lugar, NivelPersona, Patron } from './tipos'

export const BIBLIOTECA: Ejercicio[] = [...PIERNA_GLUTEO, ...TREN_SUPERIOR, ...CORE]

const POR_ID = new Map(BIBLIOTECA.map((e) => [e.id, e]))

export const ejercicioDe = (id: string): Ejercicio | undefined => POR_ID.get(id)

export const NOMBRE_IMPLEMENTO: Record<Implemento, string> = {
  banda: 'Banda elástica larga',
  minibanda: 'Minibanda de piernas',
  mancuernas: 'Mancuernas',
  kettlebell: 'Kettlebell (pesa rusa)',
  colchoneta: 'Colchoneta',
  rueda: 'Rueda abdominal',
  silla: 'Silla firme',
  banco: 'Banco plano (o sofá firme)',
  escalon: 'Escalón o cajón bajo',
  barra_dominadas: 'Barra de dominadas',
  barra: 'Barra olímpica y discos',
  rack: 'Rack o jaula de sentadillas',
  polea: 'Torre de poleas',
  jalon: 'Máquina de jalón al pecho',
  remo_sentado: 'Remo sentado en polea baja',
  prensa: 'Prensa de piernas',
  hack: 'Sentadilla hack',
  smith: 'Máquina Smith',
  maquina_extension: 'Máquina de extensión de rodilla',
  maquina_curl_femoral: 'Máquina de curl femoral',
  maquina_pecho: 'Máquina de press de pecho',
  maquina_hombro: 'Máquina de press de hombro',
  maquina_gemelo: 'Máquina de gemelo',
  maquina_hip_thrust: 'Máquina de hip thrust',
  abductora: 'Máquina abductora',
  aductora: 'Máquina aductora',
  banco_hiperextension: 'Banco de hiperextensiones (45°)',
  paralelas: 'Paralelas para fondos',
}

export const IMPLEMENTOS_CASA: Implemento[] = [
  'banda',
  'minibanda',
  'mancuernas',
  'kettlebell',
  'colchoneta',
  'rueda',
  'silla',
  'banco',
  'escalon',
  'barra_dominadas',
]

/** En el gimnasio se da por hecho que hay de todo; la persona desmarca lo que falte al empezar. */
export const IMPLEMENTOS_GIMNASIO: Implemento[] = Object.keys(NOMBRE_IMPLEMENTO) as Implemento[]

/** Herramientas sugeridas al empezar un programa en ese lugar. En casa: solo lo que casi todos tienen. */
export const implementosIniciales = (lugar: Lugar): Implemento[] =>
  lugar === 'gimnasio' ? [...IMPLEMENTOS_GIMNASIO] : ['silla', 'colchoneta']

/** Basta con tener todos los implementos de una de las alternativas. */
export const puedeHacerse = (e: Ejercicio, hay: readonly Implemento[]): boolean =>
  e.implementos.some((alt) => alt.every((i) => hay.includes(i)))

/** Ejercicio que se hace solo con el cuerpo (sin implementos o con alternativa vacía). */
export const soloCuerpo = (e: Ejercicio): boolean => e.implementos.some((alt) => alt.length === 0)

/** Rango de dificultad que encaja con cada nivel de la persona (de lo más cómodo a lo más exigente). */
export const DIFICULTAD_POR_NIVEL: Record<NivelPersona, { min: number; ideal: number; max: number }> = {
  principiante: { min: 1, ideal: 1, max: 2 },
  intermedio: { min: 2, ideal: 3, max: 4 },
  avanzado: { min: 3, ideal: 4, max: 5 },
}

export const delPatron = (patron: Patron): Ejercicio[] => BIBLIOTECA.filter((e) => e.patron === patron)

/** Escalera completa del ejercicio: de la regresión más fácil a la progresión más difícil. */
export const escaleraDe = (id: string): Ejercicio[] => {
  const inicio = ejercicioDe(id)
  if (!inicio) return []
  const abajo: Ejercicio[] = []
  const vistos = new Set([inicio.id])
  for (let e = inicio; e.regresion && !vistos.has(e.regresion);) {
    const r = ejercicioDe(e.regresion)
    if (!r) break
    vistos.add(r.id)
    abajo.unshift(r)
    e = r
  }
  const arriba: Ejercicio[] = []
  for (let e = inicio; e.progresion && !vistos.has(e.progresion);) {
    const p = ejercicioDe(e.progresion)
    if (!p) break
    vistos.add(p.id)
    arriba.push(p)
    e = p
  }
  return [...abajo, inicio, ...arriba]
}
