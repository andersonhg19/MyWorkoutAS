/* Tablas de los planes de caminar: una fila por semana y una cadena por sesión, solo el bloque principal.
   El calentamiento y el enfriamiento se añaden al generar. C = caminar vivo de la persona en su nivel. */
import { opcional, porSemana, seguidos, serie, tramo } from './notacion'
import type { NivelPlan } from './tipos'

type Tablas = Partial<Record<NivelPlan, string[][]>>

const igual = (veces: number, sesion: string): string[] => Array.from({ length: veces }, () => sesion)

/* Primeros pasos: el programa de caminata de 12 semanas del NHLBI («Your Guide to Physical Activity and Your Heart»,
   2006, p. 27), verificado contra el PDF. Minutos de caminata rápida por semana; antes y después, 5 min de caminata
   lenta (el calentamiento y el enfriamiento del generador). El NHLBI pide al menos 5 días por semana. */
export const NHLBI_RAPIDO = [5, 7, 9, 11, 13, 15, 18, 20, 23, 26, 28, 30]
export const NHLBI_SESIONES = 5
export const PRIMEROS_PASOS: Tablas = {
  principiante: porSemana(12, (s) => igual(NHLBI_SESIONES, tramo(NHLBI_RAPIDO[s - 1], 100, 'C', 0, 2))),
}

/* Cuesta amable: lento y en cuesta (Ehlen 2011; Haight 2014). Sube primero la cuesta, luego los minutos y al final
   la velocidad; una sola cosa por semana. Descarga en las semanas 4 y 8. [min, %C, cuesta] */
const CUESTA_PRINCIPIANTE: [number, number, number][] = [
  [20, 75, 2],
  [20, 75, 3],
  [22, 75, 4],
  [20, 75, 3],
  [24, 75, 5],
  [26, 75, 6],
  [28, 75, 6],
  [24, 75, 5],
  [30, 75, 7],
  [30, 75, 8],
  [33, 75, 8],
  [33, 80, 8],
]
const CUESTA_INTERMEDIO: [number, number, number][] = [
  [30, 75, 5],
  [30, 75, 6],
  [33, 75, 7],
  [28, 75, 5],
  [36, 75, 8],
  [36, 75, 9],
  [40, 75, 10],
  [32, 75, 8],
  [40, 75, 11],
  [40, 80, 11],
  [40, 80, 12],
  [44, 80, 12],
]
const cuesta = (filas: [number, number, number][]): string[][] =>
  filas.map(([min, pct, incl]) => igual(4, tramo(min, pct, 'C', incl, 2)))
export const CUESTA_AMABLE: Tablas = {
  principiante: cuesta(CUESTA_PRINCIPIANTE),
  intermedio: cuesta(CUESTA_INTERMEDIO),
}

/* Quemar grasa caminando: de 150 a 250–300 min por semana (Donnelly 2009, ACSM). Minutos totales de cada sesión,
   con calentamiento y enfriamiento; cada 4.ª semana baja ~20 %. */
const DONNELLY_TOTAL = [30, 30, 35, 28, 40, 40, 45, 36, 50, 50, 50, 40, 55, 55, 60, 60]
const FIJOS = 10
const cuestaGrasa = (s: number, base: number): number => base + (s >= 9 ? 2 : s >= 5 ? 1 : 0)
const grasa = (base: number, vigorosoDesde: number | null): string[][] =>
  porSemana(16, (s) => {
    const total = DONNELLY_TOTAL[s - 1] - FIJOS
    const incl = cuestaGrasa(s, base)
    const continuo = tramo(total, 100, 'C', incl, 2)
    /* Desde aquí se permite ~60 % de la FC de reserva en parte de la sesión (Donnelly 2009). */
    const conCuesta =
      vigorosoDesde !== null && s >= vigorosoDesde && ![4, 8, 12].includes(s)
        ? seguidos(tramo(total - 10, 100, 'C', incl, 2), tramo(10, 100, 'C', incl + 4, 3))
        : continuo
    const sexta = s >= 13 ? [opcional(tramo(DONNELLY_TOTAL[s - 1] - FIJOS - 10, 100, 'C', incl, 2))] : []
    return [continuo, conCuesta, continuo, conCuesta, continuo, ...sexta]
  })
export const QUEMAR_GRASA: Tablas = {
  principiante: grasa(0, null),
  intermedio: grasa(2, 9),
  avanzado: grasa(3, 1),
}

/* Intervalos 3+3 (Nemoto 2007; Masuki 2019): 3 min rápido (≥70 % del VO2 pico) + 3 min lento (~40 %), 5 series,
   4 días por semana. Aquí se llega a las 5 series en la semana 5. */
const tresTres = (rapido: string, s: number): string =>
  serie(s <= 2 ? 3 : s <= 4 ? 4 : 5, rapido, tramo(3, 70, 'C', 0, 1))
export const INTERVALOS_3_3: Tablas = {
  principiante: porSemana(12, (s) => igual(4, tresTres(tramo(3, 110, 'C', 2, 3), s))),
  intermedio: porSemana(12, (s) => igual(4, tresTres(tramo(3, 110, 'C', s <= 6 ? 3 : 4, 3), s + 2))),
}

/* 4×4 en cuesta (Schjerve 2008): 4 × 4 min al 85–95 % de la FC máxima caminando en cuesta, 3 min activos entre
   series, 3 días por semana, 12 semanas. Aquí, 2 series las semanas 1–2 y 3 las 3–4 en el nivel intermedio. */
const cuatroPorCuatro = (series: number, incl: number): string =>
  serie(series, tramo(4, 100, 'C', incl, 4), tramo(3, 80, 'C', 0, 1))
export const CUATRO_CUESTA: Tablas = {
  intermedio: porSemana(12, (s) => igual(3, cuatroPorCuatro(s <= 2 ? 2 : s <= 4 ? 3 : 4, s <= 8 ? 8 : 10))),
  avanzado: porSemana(12, (s) => igual(3, cuatroPorCuatro(4, s <= 4 ? 10 : s <= 8 ? 12 : 14))),
}

/* 12-3-30: 30 min al 12 % a ~4,8 km/h (3 mph). Progresión propia, una variable por semana. [min, cuesta] */
const DOCE_INTERMEDIO: [number, number][] = [
  [20, 6],
  [25, 6],
  [30, 6],
  [30, 8],
  [30, 10],
  [25, 12],
  [30, 12],
  [30, 12],
]
const DOCE_AVANZADO: [number, number][] = [
  [25, 10],
  [30, 10],
  [25, 12],
  [30, 12],
  [30, 12],
  [30, 12],
  [30, 12],
  [30, 12],
]
/* 90 % de C intermedio ≈ 4,7–5,0 km/h; 80 % de C avanzado ≈ 4,6–5,0: los dos, cerca de las 3 mph del protocolo. */
const doce = (filas: [number, number][], pct: number): string[][] =>
  filas.map(([min, incl]) => [...igual(3, tramo(min, pct, 'C', incl, 3)), opcional(tramo(30, 100, 'C', 0, 2))])
export const DOCE_3_30: Tablas = { intermedio: doce(DOCE_INTERMEDIO, 90), avanzado: doce(DOCE_AVANZADO, 80) }

/* Paseo después de comer: 2–15 min de caminata suave lo antes posible tras comer (Buffey 2022). Sin calentar. */
const paseo = (min: number): string[][] =>
  porSemana(4, () => [...igual(5, tramo(min, 85, 'C', 0, 1)), ...igual(2, opcional(tramo(min, 85, 'C', 0, 1)))])
export const PASEO_COMIDA: Tablas = { principiante: paseo(10), intermedio: paseo(15) }

/* Mantener lo perdido: ~275 min por semana (Donnelly 2009; Jakicic 2008), mezclando continuo, intervalos y cuesta. */
export const MANTENER_PESO: Tablas = {
  intermedio: porSemana(4, () => [
    tramo(50, 100, 'C', 2, 2),
    serie(5, tramo(3, 110, 'C', 3, 3), tramo(3, 70, 'C', 0, 1)),
    tramo(50, 100, 'C', 2, 2),
    tramo(45, 80, 'C', 8, 2),
    tramo(50, 100, 'C', 2, 2),
    opcional(tramo(40, 100, 'C', 0, 2)),
  ]),
  avanzado: porSemana(4, () => [
    tramo(50, 100, 'C', 4, 2),
    serie(5, tramo(3, 110, 'C', 4, 3), tramo(3, 70, 'C', 0, 1)),
    tramo(50, 100, 'C', 4, 2),
    cuatroPorCuatro(4, 10),
    tramo(50, 80, 'C', 10, 2),
    opcional(tramo(45, 100, 'C', 2, 2)),
  ]),
}

/* Salud base OMS: 150–300 min moderados por semana, o su equivalente con vigorosos (Bull 2020). */
export const SALUD_OMS: Tablas = {
  intermedio: porSemana(4, () => [...igual(5, tramo(30, 100, 'C', 1, 2)), opcional(tramo(30, 100, 'C', 1, 2))]),
  avanzado: porSemana(4, () => [
    tramo(40, 100, 'C', 3, 2),
    tramo(25, 100, 'C', 7, 3),
    tramo(40, 100, 'C', 3, 2),
    tramo(25, 100, 'C', 7, 3),
    tramo(40, 100, 'C', 3, 2),
  ]),
}

/* 10×1 en cuesta: el intervalo de bajo volumen de Gibala (10 × 60 s fuertes, ~85–90 % de la FC máxima, con 60 s
   suaves), llevado a la cinta caminando rápido en cuesta en vez de pedalear o correr. 6, 8 y 10 repeticiones cada
   dos semanas; 2–3 sesiones por semana, nunca en días seguidos. La cuesta de cada nivel es nuestra. */
const diezPorUno = (veces: number, incl: number): string =>
  serie(veces, tramo(1, 105, 'C', incl, 4), tramo(1, 75, 'C', 0, 1))
const reps10x1 = (s: number) => (s <= 2 ? 6 : s <= 4 ? 8 : 10)
export const DIEZ_POR_UNO: Tablas = {
  intermedio: porSemana(6, (s) => igual(2, diezPorUno(reps10x1(s), 8))),
  avanzado: porSemana(6, (s) => igual(3, diezPorUno(reps10x1(s), s <= 2 ? 10 : 12))),
}

/* Mochila en cuesta: caminar con carga en cuesta moderada, a ritmo constante. Se sube distancia (minutos) y carga en
   semanas distintas, un 10 % cada vez (Army Public Health); con 1–2 sesiones por semana basta (Knapik 2004). La carga
   la pone la persona: la app solo marca minutos y cuesta. [min, cuesta] */
const MOCHILA: [number, number][] = [
  [20, 3],
  [22, 3],
  [22, 4],
  [18, 3],
  [25, 4],
  [27, 5],
  [30, 5],
  [24, 4],
]
export const MOCHILA_EN_CUESTA: Tablas = {
  principiante: MOCHILA.map(([min, incl]) => igual(1, tramo(min, 80, 'C', incl, 2))),
  intermedio: MOCHILA.map(([min, incl]) => igual(2, tramo(min + 5, 85, 'C', incl + 1, 3))),
}
