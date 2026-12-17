/*
 * Rutinas sin cinta: tabata de bajo impacto, fuerza con el peso del cuerpo y movilidad.
 * Base: ACSM (fuerza 2–3 días, 1–3 series de 8–12), intervalos suaves de 20–30 s con 40–60 s de pausa,
 * sin saltos para cuidar rodillas con más peso. Las calorías salen de los MET del Compendio 2024.
 */
export type Pose = 'hola' | 'corre' | 'celebra' | 'pesa' | 'descansa'
export type TipoPaso = 'calentar' | 'trabajo' | 'pausa' | 'enfriar'

export interface Ejercicio {
  nombre: string
  como: string
  pose: Pose
}
export interface Paso extends Ejercicio {
  tipo: TipoPaso
  seg: number
}
export type Categoria = 'tabata' | 'fuerza' | 'movilidad' | 'cardio'
export interface Rutina {
  id: string
  nombre: string
  categoria: Categoria
  nivel: 1 | 2 | 3
  resumen: string
  /** Para quién no conviene, en palabras simples. */
  ojo?: string
  met: number
  pasos: Paso[]
}

const E = (nombre: string, como: string, pose: Pose = 'pesa'): Ejercicio => ({ nombre, como, pose })

const X = {
  marcha: E('Marcha en el sitio', 'Sube rodillas sin saltar y mueve los brazos.', 'corre'),
  marchaRapida: E('Marcha rápida', 'Lo más rápido que puedas sin despegar los dos pies.', 'corre'),
  brazos: E('Círculos de brazos', 'Brazos estirados, círculos hacia delante y hacia atrás.', 'hola'),
  cadera: E('Círculos de cadera', 'Manos en la cintura, círculos amplios y lentos.', 'hola'),
  sentadillaSilla: E('Sentadilla a la silla', 'Siéntate apenas y levántate empujando con los talones.'),
  sentadilla: E('Sentadilla', 'Cadera atrás, rodillas en línea con los pies, pecho arriba.'),
  sentadillaPared: E('Sentadilla en la pared', 'Espalda en la pared, rodillas a 90° o menos. Aguanta.'),
  flexionPared: E('Flexión en la pared', 'Manos en la pared a la altura del pecho; baja y empuja.'),
  flexionMesa: E('Flexión en la mesa', 'Manos en una mesa firme, cuerpo recto, baja el pecho.'),
  flexionRodillas: E('Flexión con rodillas', 'Rodillas en el piso, cuerpo recto de rodillas a cabeza.'),
  puente: E('Puente de glúteo', 'Boca arriba, sube la cadera apretando glúteos y baja lento.'),
  remo: E('Remo con toalla', 'Pisa una toalla, tira de las puntas hacia la cintura, codos atrás.'),
  talones: E('Elevación de talones', 'Apóyate en la pared y sube y baja en puntas de pie.'),
  planchaPared: E('Plancha en la pared', 'Antebrazos en la pared, cuerpo inclinado y recto. Aguanta.'),
  planchaRodillas: E('Plancha con rodillas', 'Antebrazos y rodillas en el piso, abdomen firme.'),
  zancada: E('Zancada atrás con apoyo', 'Agarra una silla, da un paso atrás y baja la rodilla.'),
  superman: E('Superman', 'Boca abajo, sube brazo y pierna contrarios, alterna.'),
  muerto: E('Bicho muerto', 'Boca arriba, estira brazo y pierna contrarios sin arquear la espalda.'),
  boxeo: E('Golpes al aire', 'Pies firmes, golpes rápidos al frente, alterna brazos.', 'corre'),
  pasoLateral: E('Paso lateral', 'Paso largo a un lado y toca el piso con la mano si puedes.', 'corre'),
  rodillas: E('Rodilla al codo', 'De pie, lleva la rodilla al codo contrario, alterna.', 'corre'),
  patada: E('Patada al frente', 'Sin saltar: patada baja al frente, alterna piernas.', 'corre'),
  escalador: E('Escalador en la mesa', 'Manos en una mesa, lleva rodillas al pecho alternando.', 'corre'),
  sentadillaBrazos: E('Sentadilla con brazos arriba', 'Al subir, estira los brazos al techo.'),
  burpeeSuave: E('Burpee sin salto', 'Manos al piso, pies atrás de a uno, vuelve y ponte de pie.', 'corre'),
  estiraPierna: E('Estira la pantorrilla', 'Manos en la pared, pierna atrás estirada, talón al piso.', 'descansa'),
  estiraMuslo: E('Estira el muslo', 'Agarra el tobillo detrás de ti; apóyate si hace falta.', 'descansa'),
  estiraEspalda: E('Gato y vaca', 'En cuatro apoyos, arquea y redondea la espalda despacio.', 'descansa'),
  estiraPecho: E('Abre el pecho', 'Manos entrelazadas atrás, abre el pecho y respira.', 'descansa'),
  respira: E('Respira', 'Inhala en 4, exhala en 6. Hombros sueltos.', 'descansa'),
  nino: E('Postura del niño', 'Rodillas al piso, glúteos a los talones, brazos al frente.', 'descansa'),
  cadera90: E('Cadera 90/90', 'Sentado, piernas en 90°, gira las rodillas a un lado y al otro.', 'descansa'),
  isquio: E('Estira atrás del muslo', 'Talón en una silla baja, pierna recta, inclínate desde la cadera.', 'descansa'),
} satisfies Record<string, Ejercicio>

const PAUSA = E('Descansa', 'Respira y camina suave por la casa.', 'descansa')
const paso = (e: Ejercicio, tipo: TipoPaso, seg: number): Paso => ({ ...e, tipo, seg })

const calentar = (seg = 45): Paso[] =>
  [X.marcha, X.brazos, X.cadera, X.sentadillaSilla, X.marchaRapida].map((e) => paso(e, 'calentar', seg))
const enfriar = (seg = 40): Paso[] =>
  [X.estiraPierna, X.estiraMuslo, X.estiraPecho, X.respira].map((e) => paso(e, 'enfriar', seg))

/** Rondas que alternan ejercicios. Sin pausa después de la última. */
const rondas = (ejercicios: Ejercicio[], n: number, trabajo: number, pausa: number): Paso[] =>
  Array.from({ length: n }, (_, i) => [
    paso(ejercicios[i % ejercicios.length], 'trabajo', trabajo),
    ...(i < n - 1 ? [paso(PAUSA, 'pausa', pausa)] : []),
  ]).flat()

const circuito = (ejercicios: Ejercicio[], vueltas: number, trabajo: number, pausa: number, entre: number) =>
  Array.from({ length: vueltas }, (_, v) => [
    ...rondas(ejercicios, ejercicios.length, trabajo, pausa),
    ...(v < vueltas - 1 ? [paso(PAUSA, 'pausa', entre)] : []),
  ]).flat()

export const RUTINAS: Rutina[] = [
  {
    id: 'R-TAB1',
    nombre: 'Tabata suave sin saltos',
    categoria: 'tabata',
    nivel: 1,
    resumen: '8 rondas de 25 s con 45 s de pausa. Cuida las rodillas.',
    met: 5,
    pasos: [
      ...calentar(),
      ...rondas([X.marchaRapida, X.sentadillaSilla, X.boxeo, X.pasoLateral], 8, 25, 45),
      ...enfriar(),
    ],
  },
  {
    id: 'R-TAB2',
    nombre: 'Tabata medio',
    categoria: 'tabata',
    nivel: 2,
    resumen: 'Dos bloques de 8 rondas de 30 s con 30 s de pausa.',
    met: 6,
    pasos: [
      ...calentar(),
      ...rondas([X.rodillas, X.sentadillaBrazos, X.boxeo, X.patada], 8, 30, 30),
      paso(PAUSA, 'pausa', 90),
      ...rondas([X.escalador, X.pasoLateral, X.marchaRapida, X.sentadilla], 8, 30, 30),
      ...enfriar(),
    ],
  },
  {
    id: 'R-TAB3',
    nombre: 'Tabata clásico 20/10',
    categoria: 'tabata',
    nivel: 3,
    resumen: '2 bloques de 8 × (20 s a tope, 10 s de pausa).',
    ojo: 'Para quien ya camina 45 minutos sin dolor. Muy exigente.',
    met: 8,
    pasos: [
      ...calentar(60),
      ...rondas([X.burpeeSuave, X.sentadilla, X.escalador, X.rodillas], 8, 20, 10),
      paso(PAUSA, 'pausa', 120),
      ...rondas([X.boxeo, X.sentadillaBrazos, X.patada, X.marchaRapida], 8, 20, 10),
      ...enfriar(),
    ],
  },
  {
    id: 'R-FUE1',
    nombre: 'Fuerza en casa, nivel 1',
    categoria: 'fuerza',
    nivel: 1,
    resumen: '6 ejercicios, 2 vueltas. Silla, pared y una toalla.',
    met: 3.5,
    pasos: [
      ...calentar(),
      ...circuito([X.sentadillaSilla, X.flexionPared, X.puente, X.remo, X.talones, X.planchaPared], 2, 40, 20, 90),
      ...enfriar(),
    ],
  },
  {
    id: 'R-FUE2',
    nombre: 'Fuerza en casa, nivel 2',
    categoria: 'fuerza',
    nivel: 2,
    resumen: '6 ejercicios, 3 vueltas de 45 s.',
    met: 5,
    pasos: [
      ...calentar(),
      ...circuito([X.sentadilla, X.flexionMesa, X.zancada, X.remo, X.puente, X.planchaRodillas], 3, 45, 15, 90),
      ...enfriar(),
    ],
  },
  {
    id: 'R-FUE3',
    nombre: 'Fuerza en casa, nivel 3',
    categoria: 'fuerza',
    nivel: 3,
    resumen: '7 ejercicios, 3 vueltas de 50 s.',
    met: 6,
    pasos: [
      ...calentar(),
      ...circuito(
        [X.sentadilla, X.flexionRodillas, X.zancada, X.superman, X.sentadillaPared, X.muerto, X.planchaRodillas],
        3,
        50,
        15,
        90,
      ),
      ...enfriar(),
    ],
  },
  {
    id: 'R-CORE',
    nombre: 'Abdomen y espalda',
    categoria: 'fuerza',
    nivel: 1,
    resumen: 'Espalda sana: 5 ejercicios, 2 vueltas.',
    met: 3.8,
    pasos: [
      ...calentar(40),
      ...circuito([X.muerto, X.superman, X.puente, X.planchaPared, X.estiraEspalda], 2, 40, 20, 60),
      ...enfriar(),
    ],
  },
  {
    id: 'R-MARCHA',
    nombre: 'Cardio en casa, 20 min',
    categoria: 'cardio',
    nivel: 1,
    resumen: 'Para el día sin cinta: marcha, golpes y pasos.',
    met: 4,
    pasos: [
      ...calentar(),
      ...rondas([X.marcha, X.boxeo, X.marchaRapida, X.pasoLateral, X.rodillas, X.patada], 12, 60, 20),
      ...enfriar(),
    ],
  },
  {
    id: 'R-MOV',
    nombre: 'Movilidad y estiramiento',
    categoria: 'movilidad',
    nivel: 1,
    resumen: 'Para el descanso activo o después de la cinta.',
    met: 2.3,
    pasos: [
      X.marcha,
      X.cadera,
      X.estiraEspalda,
      X.cadera90,
      X.isquio,
      X.estiraMuslo,
      X.estiraPierna,
      X.estiraPecho,
      X.nino,
      X.respira,
    ].map((e) => paso(e, e.pose === 'descansa' ? 'enfriar' : 'calentar', 60)),
  },
]

export const rutina = (id: string): Rutina | undefined => RUTINAS.find((r) => r.id === id)
export const duracionRutina = (r: Rutina): number => r.pasos.reduce((s, p) => s + p.seg, 0)

/** Kcal ACTIVAS: (MET − 1) × kg × horas (se descuenta el reposo, como en la cinta). La pausa vale 2 MET y
    calentar o enfriar 2,5 (Compendio 2024). Estimación: en pantalla va con "≈". */
export const kcalRutina = (r: Rutina, pesoKg: number, hasta = duracionRutina(r)): number => {
  let t = 0
  let kcal = 0
  for (const p of r.pasos) {
    const seg = Math.max(0, Math.min(p.seg, hasta - t))
    const met = p.tipo === 'trabajo' ? r.met : p.tipo === 'pausa' ? 2 : 2.5
    kcal += ((met - 1) * pesoKg * seg) / 3600
    t += p.seg
    if (t >= hasta) break
  }
  return Math.round(kcal)
}

/** En qué paso va y cuánto le queda, a los `s` segundos. */
export const pasoEn = (r: Rutina, s: number): { n: number; resta: number } | null => {
  let t = 0
  for (let n = 0; n < r.pasos.length; n++) {
    t += r.pasos[n].seg
    if (s < t) return { n, resta: t - s }
  }
  return null
}

/** La sugerida para el día sin cinta, según el nivel. */
export const sugerida = (nivel: 'nada' | 'poco' | 'regular' | 'activo', dia: number): Rutina => {
  const fuerza = nivel === 'activo' ? 'R-FUE3' : nivel === 'regular' ? 'R-FUE2' : 'R-FUE1'
  const tabata = nivel === 'activo' ? 'R-TAB2' : 'R-TAB1'
  const rueda = [fuerza, tabata, 'R-MOV', fuerza, 'R-CORE', tabata, 'R-MOV']
  return rutina(rueda[dia % rueda.length]) as Rutina
}
