/* Tablas de los planes de correr, en la misma notación. T = trote suave de la persona en su nivel; V = su ritmo de
   5 km; `5km` = prueba de 5 km a ritmo V. Al correr no se añade el 1 % de cuesta «para compensar el aire»: por debajo
   de ~10 km/h no cambia el costo (Jones y Doust 1996). */
import { opcional, porSemana, seguidos, serie, tramo } from './notacion'
import type { NivelPlan } from './tipos'

type Tablas = Partial<Record<NivelPlan, string[][]>>

const igual = (veces: number, sesion: string): string[] => Array.from({ length: veces }, () => sesion)
const corre = (min: number) => tramo(min, 100, 'T', 0, 2)
const anda = (min: number) => tramo(min, 90, 'C', 0, 1)
/** Repite los bloques uno tras otro, sin `x`: para cuando la sesión sigue con algo más. */
const enFila = (veces: number, ...bloques: string[]): string[] => Array.from({ length: veces }, () => bloques).flat()
/*
 * De cero a 5 km: la secuencia de intervalos del plan público de 9 semanas del Reino Unido (Couch to 5K, NHS; versión
 * imprimible de 2025), verificada contra el original. Cada sesión, 5 min caminando antes y después: el calentamiento
 * y el enfriamiento del generador. Solo se usan los datos (minutos corriendo y caminando), con nombre propio.
 */
export const CERO_A_5K: Tablas = {
  principiante: [
    igual(3, seguidos(...enFila(7, corre(1), anda(1.5)), corre(1))),
    igual(3, seguidos(...enFila(5, corre(1.5), anda(2)), corre(1.5))),
    igual(3, seguidos(corre(1.5), anda(1.5), corre(3), anda(3), corre(1.5), anda(1.5), corre(3))),
    igual(3, seguidos(corre(3), anda(1.5), corre(5), anda(2.5), corre(3), anda(1.5), corre(5))),
    [seguidos(corre(5), anda(3), corre(5), anda(3), corre(5)), seguidos(corre(8), anda(5), corre(8)), corre(20)],
    [seguidos(corre(5), anda(3), corre(8), anda(3), corre(5)), seguidos(corre(10), anda(3), corre(10)), corre(25)],
    igual(3, corre(25)),
    igual(3, corre(28)),
    igual(3, corre(30)),
  ],
}

/*
 * Correr y caminar alternando: la idea de Galloway (pausas de 30 s caminando), con tabla propia. El tramo corriendo
 * crece; la sesión no sube más de ~10 % por semana (Frandsen 2025). Descarga en la semana 4.
 * [veces, min corriendo, min caminando]
 */
const GALLOWAY_PRINCIPIANTE: [number, number, number][] = [
  [12, 0.5, 1],
  [11, 0.75, 1],
  [10, 1, 1],
  [8, 1, 1],
  [10, 1.5, 0.5],
  [9, 2, 0.5],
  [8, 2.5, 0.5],
  [7, 3, 0.5],
]
const GALLOWAY_INTERMEDIO: [number, number, number][] = [
  [6, 4, 0.5],
  [6, 4.5, 0.5],
  [6, 5, 0.5],
  [5, 4, 0.5],
  [6, 5.5, 0.5],
  [6, 6, 0.5],
  [6, 6.5, 0.5],
  [6, 7, 0.5],
]
/* Dos sesiones un poco más cortas y la tercera, la de la tabla. */
const galloway = (filas: [number, number, number][]): string[][] =>
  filas.map(([v, c, a]) => {
    const larga = serie(v, corre(c), anda(a))
    const corta = serie(Math.max(4, v - 2), corre(c), anda(a))
    return [corta, corta, larga]
  })
export const CORRER_CAMINAR: Tablas = {
  principiante: galloway(GALLOWAY_PRINCIPIANTE),
  intermedio: galloway(GALLOWAY_INTERMEDIO),
}

/*
 * Zonas de Daniels expresadas sobre el ritmo de 5 km (V): umbral T ≈ 95 % de V; intervalos I ≈ 103 % de V.
 * Recuperación trotando muy suave (si sale por debajo de 6 km/h, caminando).
 */
const umbral = (veces: number, min: number) => serie(veces, tramo(min, 95, 'V', 1, 3), tramo(2, 80, 'T', 0, 1))
const intervalos = (veces: number, min: number) => serie(veces, tramo(min, 103, 'V', 1, 4), tramo(2, 70, 'T', 0, 1))

/* 5 km mejor. Intermedio: 3 sesiones (suave, calidad, larga) y una suave opcional. Avanzado: 4 con 2 de calidad.
   Descarga en la semana 4; la 8 termina con una prueba de 5 km. */
const CALIDAD_5K = [
  umbral(3, 6),
  intervalos(4, 3),
  umbral(3, 8),
  intervalos(3, 3),
  umbral(2, 10),
  intervalos(5, 3),
  umbral(3, 8),
  intervalos(3, 2),
]
const LARGA_5K = [35, 38, 40, 30, 44, 48, 50, 0]
const SUAVE_5K = [25, 25, 28, 20, 28, 30, 30, 20]
export const CINCO_K_MEJOR: Tablas = {
  intermedio: porSemana(8, (s) => [
    corre(SUAVE_5K[s - 1]),
    CALIDAD_5K[s - 1],
    s === 8 ? '5km' : corre(LARGA_5K[s - 1]),
    opcional(corre(SUAVE_5K[s - 1])),
  ]),
  avanzado: porSemana(8, (s) => [
    corre(SUAVE_5K[s - 1] + 10),
    s === 8 ? intervalos(4, 2) : intervalos(s === 4 ? 4 : s >= 5 ? 6 : 5, 3),
    corre(SUAVE_5K[s - 1] + 5),
    s === 8 ? '5km' : umbral(s === 4 ? 2 : 3, s >= 5 ? 10 : 8),
    opcional(s === 8 ? corre(25) : corre(LARGA_5K[s - 1] + 10)),
  ]),
}

/* 10 km. La sesión larga sube ~10 % por semana (Frandsen 2025); descarga en la 4 y la 8.
   Principiante: 3 carreras y 2 opcionales caminando en cuesta (el «entrenamiento cruzado» de los planes clásicos). */
const LARGA_10K_PRINCIPIANTE = [32, 35, 38, 30, 42, 46, 50, 35]
const LARGA_10K_INTERMEDIO = [45, 50, 55, 45, 60, 65, 70, 50]
const cruzado = opcional(tramo(30, 80, 'C', 6, 2))
export const DIEZ_K: Tablas = {
  principiante: porSemana(8, (s) => {
    const larga = LARGA_10K_PRINCIPIANTE[s - 1]
    return [corre(Math.round(larga * 0.7)), corre(Math.round(larga * 0.8)), corre(larga), cruzado, cruzado]
  }),
  intermedio: porSemana(8, (s) => {
    const larga = LARGA_10K_INTERMEDIO[s - 1]
    const calidad = s % 4 === 0 ? umbral(2, 6) : s % 2 ? umbral(3, 8) : umbral(2, 12)
    return [corre(Math.round(larga * 0.6)), calidad, corre(Math.round(larga * 0.65)), corre(larga), cruzado]
  }),
}

/* Media maratón: 12 semanas, 4 carreras por semana; la larga sube ~10 % y se descarga en la 4 y la 8;
   la 12 es más suave para llegar fresco. */
const LARGA_MEDIA_PRINCIPIANTE = [45, 50, 55, 45, 60, 66, 72, 60, 80, 88, 96, 60]
const LARGA_MEDIA_INTERMEDIO = [60, 66, 72, 60, 80, 88, 96, 75, 105, 112, 120, 70]
export const MEDIA_MARATON: Tablas = {
  principiante: porSemana(12, (s) => {
    const larga = LARGA_MEDIA_PRINCIPIANTE[s - 1]
    const suave = Math.min(40, Math.round(larga * 0.6))
    return [corre(suave), corre(Math.round(larga * 0.65)), corre(suave), corre(larga), cruzado]
  }),
  intermedio: porSemana(12, (s) => {
    const larga = LARGA_MEDIA_INTERMEDIO[s - 1]
    const suave = Math.min(50, Math.round(larga * 0.5))
    const calidad = s === 12 ? umbral(2, 6) : s % 4 === 0 ? umbral(2, 8) : umbral(3, s >= 9 ? 10 : 8)
    return [corre(suave), calidad, corre(suave), corre(larga), cruzado]
  }),
}

/* 4×4 corriendo (Helgerud 2007): 4 × 4 min al 90–95 % de la FC máxima con 3 min al 70 % trotando suave.
   Intermedio: 2 por semana (pauta de Generation 100) y una suave; 3 series las semanas 1–2.
   Avanzado: 3 por semana, 8 semanas (Helgerud). Al progresar sube primero la cuesta. */
const cuatro = (series: number, incl: number) => serie(series, tramo(4, 100, 'V', incl, 4), tramo(3, 70, 'T', 0, 1))
export const CUATRO_VO2: Tablas = {
  intermedio: porSemana(8, (s) => [cuatro(s <= 2 ? 3 : 4, 1), corre(30), cuatro(s <= 2 ? 3 : 4, 1)]),
  avanzado: porSemana(8, (s) => igual(3, cuatro(4, s <= 4 ? 1 : 2))),
}
