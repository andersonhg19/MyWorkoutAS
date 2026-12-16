/*
 * Fuerza en casa a la medida: la persona dice qué implementos tiene, qué zonas quiere trabajar (por ejemplo
 * "solo tren superior, abdomen y cardio" para cuidar las rodillas), su nivel y sus minutos, y aquí se arma
 * la rutina con series, repeticiones y descansos.
 *
 * Bases:
 * - ACSM 2026 (fuerza): 2 o más días por semana, 2 o más series por ejercicio, terminar 2-3 repeticiones antes
 *   del fallo (RIR 2-3); bandas y peso del cuerpo sirven; descansos cortos o largos dan resultados parecidos.
 * - ACSM 2009 / OMS 2020 (peso): 150-300 min de actividad por semana; la fuerza conserva músculo al bajar.
 * - Plantilla por patrones (empuje/tracción, horizontal/vertical, core antiextensión y antirotación) para
 *   equilibrar, como hacen wger y Liftosaur. Catálogo propio, con nombres y textos escritos aquí.
 * - kcal con MET del Compendio de Actividad Física: fuerza moderada ~3,5-5; pausas ~2.
 */
import type { Paso, Pose, Rutina } from '../rutinas'

export type Implemento = 'mancuernas' | 'banda' | 'minibanda' | 'colchoneta' | 'rueda' | 'caminadora'
export type Region = 'superior' | 'core' | 'inferior' | 'cardio'
export type Patron =
  | 'empujeH'
  | 'traccionH'
  | 'empujeV'
  | 'traccionV'
  | 'hombro'
  | 'biceps'
  | 'triceps'
  | 'antiextension'
  | 'antirotacion'
  | 'flexion'
  | 'lumbar'
  | 'sentadilla'
  | 'bisagra'
  | 'gluteo'
  | 'cardio'

export type Grupo =
  | 'Pecho'
  | 'Espalda'
  | 'Hombros'
  | 'Bíceps'
  | 'Tríceps'
  | 'Abdomen'
  | 'Oblicuos'
  | 'Lumbar'
  | 'Glúteos'
  | 'Piernas'
  | 'Cardio'

export interface EjercicioFuerza {
  id: string
  nombre: string
  como: string
  grupo: Grupo
  region: Region
  patron: Patron
  /** Alternativas: basta con tener TODOS los de una de ellas. [] = solo el cuerpo. */
  necesita: Implemento[][]
  nivel: 1 | 2 | 3 | 4 | 5
  /** 'si' carga la rodilla; 'apoyo' se arrodilla sobre la colchoneta; 'no' la deja en paz. */
  rodilla: 'no' | 'apoyo' | 'si'
  tipo: 'reps' | 'tiempo'
  /** Se hace con cada lado: las repeticiones son por lado. */
  porLado?: boolean
  met: number
  pose: Pose
}

export const NOMBRE_IMPLEMENTO: Record<Implemento, string> = {
  mancuernas: 'Mancuernas',
  banda: 'Banda elástica larga',
  minibanda: 'Mini banda de piernas',
  colchoneta: 'Colchoneta',
  rueda: 'Rueda abdominal',
  caminadora: 'Caminadora',
}
export const NOMBRE_REGION: Record<Region, string> = {
  superior: 'Tren superior',
  core: 'Abdomen y core',
  inferior: 'Tren inferior',
  cardio: 'Cardio',
}

const E = (
  id: string,
  nombre: string,
  como: string,
  grupo: Grupo,
  region: Region,
  patron: Patron,
  necesita: Implemento[][],
  nivel: EjercicioFuerza['nivel'],
  rodilla: EjercicioFuerza['rodilla'] = 'no',
  extra: Partial<Pick<EjercicioFuerza, 'tipo' | 'porLado' | 'met' | 'pose'>> = {},
): EjercicioFuerza => ({
  id,
  nombre,
  como,
  grupo,
  region,
  patron,
  necesita,
  nivel,
  rodilla,
  tipo: extra.tipo ?? 'reps',
  porLado: extra.porLado,
  met: extra.met ?? 3.5,
  pose: extra.pose ?? 'pesa',
})

const M: Implemento[] = ['mancuernas']
const B: Implemento[] = ['banda']
const C: Implemento[] = ['colchoneta']
const MC: Implemento[] = ['mancuernas', 'colchoneta']
const MB: Implemento[] = ['minibanda']
const MBC: Implemento[] = ['minibanda', 'colchoneta']
const RC: Implemento[] = ['rueda', 'colchoneta']
const CUERPO: Implemento[] = []
const T = { tipo: 'tiempo' as const }

export const EJERCICIOS: EjercicioFuerza[] = [
  // Empuje horizontal (pecho)
  E(
    'flex-pared',
    'Flexión en la pared',
    'Manos en la pared a la altura del pecho; baja el pecho y empuja.',
    'Pecho',
    'superior',
    'empujeH',
    [CUERPO],
    1,
  ),
  E(
    'flex-mesa',
    'Flexión inclinada',
    'Manos en una mesa o sofá firme, cuerpo recto; baja y empuja.',
    'Pecho',
    'superior',
    'empujeH',
    [CUERPO],
    2,
  ),
  E(
    'flex-rodillas',
    'Flexión con rodillas',
    'Rodillas en la colchoneta, cuerpo recto de rodillas a cabeza.',
    'Pecho',
    'superior',
    'empujeH',
    [C],
    2,
    'apoyo',
  ),
  E(
    'flex',
    'Flexión clásica',
    'Manos bajo los hombros, abdomen firme, baja el pecho casi al piso.',
    'Pecho',
    'superior',
    'empujeH',
    [CUERPO],
    4,
    'no',
    { met: 4 },
  ),
  E(
    'press-suelo',
    'Press de pecho en el suelo',
    'Boca arriba, codos a 45°; sube las mancuernas sin chocarlas.',
    'Pecho',
    'superior',
    'empujeH',
    [MC],
    2,
  ),
  E(
    'aperturas',
    'Aperturas en el suelo',
    'Boca arriba, brazos casi rectos; abre hasta tocar el piso con los codos.',
    'Pecho',
    'superior',
    'empujeH',
    [MC],
    2,
  ),
  E(
    'press-banda',
    'Press de pecho con banda',
    'Banda por la espalda; empuja al frente hasta estirar los brazos.',
    'Pecho',
    'superior',
    'empujeH',
    [B],
    2,
  ),
  // Tracción horizontal (espalda)
  E(
    'remo-una',
    'Remo a una mano',
    'Mano y rodilla en una silla, espalda recta; lleva la mancuerna a la cadera.',
    'Espalda',
    'superior',
    'traccionH',
    [M],
    2,
    'no',
    { porLado: true },
  ),
  E(
    'remo-banda',
    'Remo con banda sentado',
    'Banda en los pies, espalda recta; codos atrás pegados al cuerpo.',
    'Espalda',
    'superior',
    'traccionH',
    [B],
    1,
  ),
  E(
    'remo-incl',
    'Remo inclinado con mancuernas',
    'Inclínate desde la cadera, espalda recta; sube las dos mancuernas.',
    'Espalda',
    'superior',
    'traccionH',
    [M],
    3,
  ),
  E(
    'pull-apart',
    'Separación con banda',
    'Brazos al frente, separa la banda hasta el pecho juntando omóplatos.',
    'Hombros',
    'superior',
    'traccionH',
    [B],
    1,
  ),
  E(
    'face-pull',
    'Tirón a la cara con banda',
    'Banda anclada a la altura de los ojos; tira hacia la frente abriendo codos.',
    'Hombros',
    'superior',
    'traccionH',
    [B],
    2,
  ),
  // Tracción vertical
  E(
    'jalon-banda',
    'Jalón con banda',
    'Banda anclada arriba; baja los codos hacia las costillas.',
    'Espalda',
    'superior',
    'traccionV',
    [B],
    2,
  ),
  E(
    'pullover',
    'Pullover en el suelo',
    'Boca arriba, una mancuerna con las dos manos; llévala atrás de la cabeza y vuelve.',
    'Espalda',
    'superior',
    'traccionV',
    [MC],
    2,
  ),
  // Empuje vertical y hombro
  E(
    'press-hombro',
    'Press de hombros sentado',
    'Sentado, espalda apoyada; sube las mancuernas sin arquear la espalda.',
    'Hombros',
    'superior',
    'empujeV',
    [M],
    2,
  ),
  E(
    'arnold',
    'Press Arnold',
    'Empieza con las palmas hacia ti y gíralas mientras subes.',
    'Hombros',
    'superior',
    'empujeV',
    [M],
    3,
  ),
  E(
    'press-hombro-banda',
    'Press de hombros con banda',
    'Pisa la banda y empuja hacia el techo.',
    'Hombros',
    'superior',
    'empujeV',
    [B],
    2,
  ),
  E(
    'lateral',
    'Elevación lateral',
    'Codos apenas doblados; sube a los lados hasta la altura de los hombros.',
    'Hombros',
    'superior',
    'hombro',
    [M],
    2,
  ),
  E(
    'frontal',
    'Elevación frontal',
    'Sube al frente hasta los ojos, sin balancear.',
    'Hombros',
    'superior',
    'hombro',
    [M],
    1,
  ),
  E(
    'pajaros',
    'Pájaros sentado',
    'Sentado e inclinado al frente; abre los brazos a los lados.',
    'Hombros',
    'superior',
    'hombro',
    [M],
    2,
  ),
  E(
    'encogimientos',
    'Encogimientos de hombros',
    'Mancuernas a los lados; sube los hombros a las orejas y baja lento.',
    'Hombros',
    'superior',
    'hombro',
    [M],
    1,
  ),
  // Brazos
  E(
    'curl',
    'Curl de bíceps',
    'Codos pegados al cuerpo; sube y baja en 3 segundos.',
    'Bíceps',
    'superior',
    'biceps',
    [M],
    1,
  ),
  E('martillo', 'Curl martillo', 'Palmas mirándose; sube sin mover los codos.', 'Bíceps', 'superior', 'biceps', [M], 1),
  E(
    'curl-banda',
    'Curl con banda',
    'Pisa la banda y dobla los codos hasta los hombros.',
    'Bíceps',
    'superior',
    'biceps',
    [B],
    1,
  ),
  E(
    'concentrado',
    'Curl concentrado',
    'Sentado, codo apoyado en el muslo; sube despacio.',
    'Bíceps',
    'superior',
    'biceps',
    [M],
    2,
    'no',
    { porLado: true },
  ),
  E(
    'triceps-cabeza',
    'Extensión de tríceps sobre la cabeza',
    'Una mancuerna con las dos manos atrás de la cabeza; estira los brazos.',
    'Tríceps',
    'superior',
    'triceps',
    [M],
    2,
  ),
  E(
    'rompecraneos',
    'Rompecráneos en el suelo',
    'Boca arriba, codos al techo; baja las mancuernas junto a la cabeza.',
    'Tríceps',
    'superior',
    'triceps',
    [MC],
    3,
  ),
  E(
    'patada-triceps',
    'Patada de tríceps',
    'Inclinado, codo pegado; estira el brazo hacia atrás.',
    'Tríceps',
    'superior',
    'triceps',
    [M],
    2,
    'no',
    { porLado: true },
  ),
  E(
    'triceps-banda',
    'Extensión de tríceps con banda',
    'Banda anclada arriba; estira los brazos hacia abajo.',
    'Tríceps',
    'superior',
    'triceps',
    [B],
    1,
  ),
  // Core: antiextensión
  E(
    'plancha',
    'Plancha en antebrazos',
    'Codos bajo los hombros, cuerpo recto, aprieta abdomen y glúteos.',
    'Abdomen',
    'core',
    'antiextension',
    [C],
    2,
    'no',
    T,
  ),
  E(
    'plancha-rodillas',
    'Plancha con rodillas',
    'Antebrazos y rodillas en la colchoneta, abdomen firme.',
    'Abdomen',
    'core',
    'antiextension',
    [C],
    1,
    'apoyo',
    T,
  ),
  E(
    'bicho-muerto',
    'Bicho muerto',
    'Boca arriba, estira brazo y pierna contrarios sin despegar la espalda.',
    'Abdomen',
    'core',
    'antiextension',
    [C],
    1,
  ),
  E(
    'bicho-peso',
    'Bicho muerto con peso',
    'Igual, sosteniendo una mancuerna o la banda con los brazos arriba.',
    'Abdomen',
    'core',
    'antiextension',
    [MC, ['banda', 'colchoneta']],
    3,
  ),
  E(
    'rueda-corta',
    'Rueda abdominal corta',
    'De rodillas; rueda al frente solo un poco y vuelve con el abdomen.',
    'Abdomen',
    'core',
    'antiextension',
    [RC],
    3,
    'apoyo',
  ),
  E(
    'rueda',
    'Rueda abdominal completa',
    'De rodillas; rueda hasta casi estirarte sin arquear la espalda.',
    'Abdomen',
    'core',
    'antiextension',
    [RC],
    4,
    'apoyo',
    { met: 4 },
  ),
  E(
    'hueco',
    'Hueco',
    'Boca arriba, despega hombros y piernas, espalda baja pegada. Aguanta.',
    'Abdomen',
    'core',
    'antiextension',
    [C],
    3,
    'no',
    T,
  ),
  // Core: antirotación y oblicuos
  E(
    'plancha-lateral',
    'Plancha lateral',
    'De lado, codo bajo el hombro; sube la cadera. Rodillas o pies.',
    'Oblicuos',
    'core',
    'antirotacion',
    [C],
    2,
    'no',
    { ...T, porLado: true },
  ),
  E(
    'pallof',
    'Press Pallof con banda',
    'Banda anclada a un lado; empuja al frente sin dejar que te gire.',
    'Oblicuos',
    'core',
    'antirotacion',
    [B],
    2,
    'no',
    { porLado: true },
  ),
  E(
    'giro-ruso',
    'Giro ruso con mancuerna',
    'Sentado, pies en el piso, espalda recta; gira llevando el peso a cada lado.',
    'Oblicuos',
    'core',
    'antirotacion',
    [MC],
    2,
  ),
  E(
    'lenador',
    'Leñador con banda',
    'Banda anclada arriba; tira en diagonal hacia la cadera contraria.',
    'Oblicuos',
    'core',
    'antirotacion',
    [B],
    2,
    'no',
    { porLado: true },
  ),
  // Core: flexión y lumbar
  E(
    'crunch',
    'Abdominal corto',
    'Boca arriba, rodillas dobladas; despega solo los hombros.',
    'Abdomen',
    'core',
    'flexion',
    [C],
    1,
  ),
  E(
    'crunch-inverso',
    'Abdominal inverso',
    'Boca arriba, rodillas al pecho; despega la cadera un poco.',
    'Abdomen',
    'core',
    'flexion',
    [C],
    2,
  ),
  E(
    'piernas-arriba',
    'Elevación de piernas',
    'Boca arriba, manos bajo la cadera; sube y baja las piernas rectas.',
    'Abdomen',
    'core',
    'flexion',
    [C],
    3,
  ),
  E(
    'velita',
    'Velita',
    'Boca arriba, sube la cadera y las piernas al techo con control. Ojo con el cuello.',
    'Abdomen',
    'core',
    'flexion',
    [C],
    4,
  ),
  E(
    'superman',
    'Superman',
    'Boca abajo, sube brazo y pierna contrarios y alterna.',
    'Lumbar',
    'core',
    'lumbar',
    [C],
    1,
  ),
  E(
    'pajaro-perro',
    'Pájaro perro',
    'En cuatro apoyos, estira brazo y pierna contrarios sin girar la cadera.',
    'Lumbar',
    'core',
    'lumbar',
    [C],
    1,
    'apoyo',
  ),
  // Tren inferior (solo si lo elige)
  E(
    'puente',
    'Puente de glúteo',
    'Boca arriba, sube la cadera apretando glúteos; baja lento.',
    'Glúteos',
    'inferior',
    'gluteo',
    [C],
    1,
    'si',
  ),
  E(
    'puente-banda',
    'Puente con mini banda',
    'Igual, con la mini banda sobre las rodillas; empuja hacia afuera.',
    'Glúteos',
    'inferior',
    'gluteo',
    [MBC],
    2,
    'si',
  ),
  E(
    'almeja',
    'Almeja con mini banda',
    'De lado, rodillas dobladas; abre la rodilla de arriba sin girar la cadera.',
    'Glúteos',
    'inferior',
    'gluteo',
    [MBC],
    1,
    'no',
    { porLado: true },
  ),
  E(
    'abduccion',
    'Abducción tumbado',
    'De lado, pierna de arriba recta; súbela con la mini banda.',
    'Glúteos',
    'inferior',
    'gluteo',
    [MBC],
    1,
    'no',
    { porLado: true },
  ),
  E(
    'patada-gluteo',
    'Patada de glúteo',
    'En cuatro apoyos con la mini banda; lleva un talón al techo.',
    'Glúteos',
    'inferior',
    'gluteo',
    [MBC],
    2,
    'apoyo',
    { porLado: true },
  ),
  E(
    'paso-lateral',
    'Paso lateral con mini banda',
    'Semiflexionado, pasos cortos de lado sin juntar los pies.',
    'Glúteos',
    'inferior',
    'gluteo',
    [MB],
    2,
    'si',
  ),
  E(
    'sentadilla-silla',
    'Sentadilla a la silla',
    'Siéntate apenas y levántate empujando con los talones.',
    'Piernas',
    'inferior',
    'sentadilla',
    [CUERPO],
    1,
    'si',
  ),
  E(
    'goblet',
    'Sentadilla con mancuerna',
    'Mancuerna al pecho, cadera atrás, rodillas en línea con los pies.',
    'Piernas',
    'inferior',
    'sentadilla',
    [M],
    2,
    'si',
    { met: 5 },
  ),
  E(
    'rumano',
    'Peso muerto rumano',
    'Rodillas apenas dobladas; baja las mancuernas por los muslos con la espalda recta.',
    'Piernas',
    'inferior',
    'bisagra',
    [M],
    3,
    'si',
    { met: 5 },
  ),
  // Cardio sin impacto en casa
  E(
    'boxeo',
    'Golpes al aire',
    'Pies firmes, golpes rápidos al frente alternando brazos.',
    'Cardio',
    'cardio',
    'cardio',
    [CUERPO],
    1,
    'no',
    { ...T, met: 4.5, pose: 'corre' },
  ),
  E(
    'boxeo-pesas',
    'Golpes con mancuernas ligeras',
    'Golpes al frente cortos y rápidos con poco peso.',
    'Cardio',
    'cardio',
    'cardio',
    [M],
    2,
    'no',
    { ...T, met: 5, pose: 'corre' },
  ),
  E(
    'marcha',
    'Marcha en el sitio',
    'Sube rodillas sin saltar y bracea.',
    'Cardio',
    'cardio',
    'cardio',
    [CUERPO],
    1,
    'si',
    { ...T, met: 4, pose: 'corre' },
  ),
]

export const ejercicio = (id: string): EjercicioFuerza | undefined => EJERCICIOS.find((e) => e.id === id)

export interface Preferencias {
  implementos: Implemento[]
  regiones: Region[]
  /** Sin nada que cargue la rodilla (ni sentadillas ni marcha). Lo de rodillas sobre la colchoneta sí. */
  cuidarRodilla: boolean
  nivel: 1 | 2 | 3 | 4 | 5
  minutos: number
  /** Para ajustar descansos y repeticiones; no cambia qué ejercicios se pueden hacer. */
  sexo?: 'M' | 'F' | 'X'
}

/** De entrada: en mujeres, todo el cuerpo con énfasis en piernas y glúteos (en casa, sin gimnasio). */
export const preferenciasIniciales = (sexo?: Preferencias['sexo']): Preferencias =>
  sexo === 'F'
    ? { ...PREFERENCIAS_INICIALES, regiones: ['inferior', 'superior', 'core', 'cardio'], cuidarRodilla: false, sexo }
    : { ...PREFERENCIAS_INICIALES, sexo }

/** Las mujeres se fatigan menos entre series a la misma intensidad relativa (Hunter 2014): descansan
 *  15 s menos y, en los niveles de inicio, hacen 2 repeticiones más. */
export const dosisPara = (nivel: Preferencias['nivel'], sexo?: Preferencias['sexo']): Prescripcion => {
  const d = PRESCRIPCION[nivel]
  if (sexo !== 'F') return d
  return { ...d, descanso: Math.max(45, d.descanso - 15), reps: nivel <= 3 ? d.reps + 2 : d.reps }
}

export const PREFERENCIAS_INICIALES: Preferencias = {
  implementos: ['mancuernas', 'banda', 'minibanda', 'colchoneta', 'rueda', 'caminadora'],
  regiones: ['superior', 'core', 'cardio'],
  cuidarRodilla: true,
  nivel: 1,
  minutos: 30,
}

const tiene = (e: EjercicioFuerza, hay: Implemento[]) => e.necesita.some((alt) => alt.every((i) => hay.includes(i)))

/** Lo que se puede hacer con esos implementos, zonas, nivel (hasta uno más) y rodilla. */
export const posibles = (p: Preferencias): EjercicioFuerza[] =>
  EJERCICIOS.filter(
    (e) =>
      p.regiones.includes(e.region) &&
      tiene(e, p.implementos) &&
      e.nivel <= p.nivel + 1 &&
      !(p.cuidarRodilla && e.rodilla === 'si'),
  )

/** Orden de patrones para equilibrar: empuje y tracción alternados, después brazos y core. */
const PLANTILLA: Record<Region, Patron[]> = {
  superior: ['empujeH', 'traccionH', 'empujeV', 'traccionV', 'hombro', 'biceps', 'triceps'],
  core: ['antiextension', 'antirotacion', 'flexion', 'lumbar'],
  inferior: ['sentadilla', 'gluteo', 'bisagra', 'gluteo'],
  cardio: [],
}

export interface Prescripcion {
  series: number
  reps: number
  segundos: number
  descanso: number
  /** Repeticiones que deberían quedar en reserva al terminar cada serie. */
  rir: number
}

/** Series, repeticiones o segundos y descanso por nivel (ACSM: 2+ series, 8-15 reps, RIR 2-3 para empezar). */
export const PRESCRIPCION: Record<Preferencias['nivel'], Prescripcion> = {
  1: { series: 2, reps: 12, segundos: 20, descanso: 60, rir: 3 },
  2: { series: 2, reps: 12, segundos: 30, descanso: 60, rir: 3 },
  3: { series: 3, reps: 10, segundos: 40, descanso: 60, rir: 2 },
  4: { series: 3, reps: 12, segundos: 45, descanso: 75, rir: 2 },
  5: { series: 4, reps: 10, segundos: 60, descanso: 90, rir: 1 },
}

/** Segundos que toma una repetición controlada (2 bajando, 1 subiendo, una pausa). */
const SEG_POR_REP = 3.5
/** ACSM: al menos 2 series por ejercicio. */
const MIN_SERIES = 2
/** Lo que se tarda en cambiar de ejercicio. */
const CAMBIO = 20

export interface Bloque {
  ejercicio: EjercicioFuerza
  series: number
  /** Repeticiones por serie (por lado si es unilateral), o 0 si va por tiempo. */
  reps: number
  segundos: number
  descanso: number
  rir: number
}

export interface RutinaMia {
  calentar: number
  bloques: Bloque[]
  /** Minutos de cardio al final, en la cinta si la tiene o en casa si no. */
  cardio: number
  enfriar: number
  /** De qué zonas y grupos salió, para mostrarlo. */
  grupos: Grupo[]
}

const trabajoDe = (b: Omit<Bloque, 'ejercicio'> & { ejercicio: EjercicioFuerza }) =>
  b.ejercicio.tipo === 'tiempo'
    ? b.segundos * (b.ejercicio.porLado ? 2 : 1)
    : b.reps * SEG_POR_REP * (b.ejercicio.porLado ? 2 : 1)

/** Segundos que se lleva un bloque con sus descansos. */
export const duracionBloque = (b: Bloque): number => b.series * trabajoDe(b) + (b.series - 1) * b.descanso + CAMBIO

/** Un número fijo pero distinto cada día: así la rutina cambia y es repetible el mismo día. */
const semilla = (texto: string) => {
  let h = 2166136261
  for (const ch of texto) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    return ((h ^= h >>> 16) >>> 0) / 4294967296
  }
}

/**
 * Arma la rutina:
 * 1. Filtra por implementos, zonas, nivel y rodilla.
 * 2. Reparte el tiempo: 5 min de calentamiento, 3 de vuelta a la calma; si hay cardio, un 35 % de lo que queda.
 * 3. Recorre la plantilla de patrones alternando zonas y llena el cupo de fuerza.
 * 4. En cada patrón elige el ejercicio más cercano a su nivel que no hizo la última vez.
 * 5. Pone series, reps o segundos y descanso del nivel; si no cabe, quita series al último.
 */
export const armarRutina = (p: Preferencias, dia: string, ultima: string[] = []): RutinaMia => {
  const azar = semilla(`${dia}|${p.nivel}|${p.regiones.join()}`)
  const hay = posibles(p)
  const conCardio = p.regiones.includes('cardio')
  const calentar = 5
  const enfriar = 3
  const libre = Math.max(5, p.minutos - calentar - enfriar)
  const soloCardio = p.regiones.every((r) => r === 'cardio')
  const cardio = conCardio ? (soloCardio ? libre : Math.round(libre * 0.35)) : 0
  let cupo = (libre - cardio) * 60
  const dosis = dosisPara(p.nivel, p.sexo)
  const orden =
    p.sexo === 'F' ? (['inferior', 'superior', 'core'] as const) : (['superior', 'core', 'inferior'] as const)
  const zonas = orden.filter((r) => p.regiones.includes(r))
  const colas = zonas.map((r) => [...PLANTILLA[r]])
  const usados = new Set<string>()
  const bloques: Bloque[] = []
  for (let vuelta = 0; cupo > 0 && colas.some((c) => c.length); vuelta++) {
    const cola = colas[vuelta % colas.length]
    const patron = cola.shift()
    if (!patron) continue
    const opciones = hay.filter((e) => e.patron === patron && !usados.has(e.id))
    if (!opciones.length) continue
    const puntaje = (e: EjercicioFuerza) =>
      Math.abs(e.nivel - p.nivel) * 2 + (ultima.includes(e.id) ? 3 : 0) + (e.nivel > p.nivel ? 1 : 0) + azar()
    const elegido = [...opciones].sort((a, b) => puntaje(a) - puntaje(b))[0]
    /* Un nivel más arriba: una serie menos, pero nunca menos de 2 (ACSM). */
    const series = Math.max(MIN_SERIES, dosis.series - (elegido.nivel > p.nivel ? 1 : 0))
    const b: Bloque = {
      ejercicio: elegido,
      series,
      reps: elegido.tipo === 'reps' ? dosis.reps : 0,
      segundos: elegido.tipo === 'tiempo' ? dosis.segundos : 0,
      descanso: dosis.descanso,
      rir: dosis.rir,
    }
    let dura = duracionBloque(b)
    while (dura > cupo && b.series > MIN_SERIES) {
      b.series -= 1
      dura = duracionBloque(b)
    }
    if (dura > cupo && bloques.length) break
    bloques.push(b)
    usados.add(elegido.id)
    cupo -= dura
  }
  const grupos = [...new Set([...bloques.map((b) => b.ejercicio.grupo), ...(cardio ? (['Cardio'] as Grupo[]) : [])])]
  return { calentar, bloques, cardio, enfriar, grupos }
}

const CALENTAR: [string, string, Pose][] = [
  ['Círculos de brazos', 'Brazos estirados, círculos hacia delante y hacia atrás.', 'hola'],
  ['Rotación de tronco', 'De pie, gira el tronco de lado a lado con los brazos sueltos.', 'hola'],
  ['Golpes suaves', 'Golpes al aire sin fuerza para subir la temperatura.', 'corre'],
  ['Gato y vaca', 'En cuatro apoyos, arquea y redondea la espalda despacio.', 'descansa'],
  ['Abre el pecho', 'Manos entrelazadas atrás, abre el pecho y respira.', 'descansa'],
]
const ENFRIAR: [string, string, Pose][] = [
  ['Estira el pecho', 'Brazo en el marco de una puerta, gira suave hacia el otro lado.', 'descansa'],
  ['Estira la espalda', 'Abrázate y redondea la espalda. Respira hondo.', 'descansa'],
  ['Respira', 'Inhala en 4, exhala en 6. Hombros sueltos.', 'descansa'],
]

const textoDosis = (b: Bloque) =>
  b.ejercicio.tipo === 'tiempo'
    ? `${b.segundos} s${b.ejercicio.porLado ? ' por lado' : ''}`
    : `${b.reps} repeticiones${b.ejercicio.porLado ? ' por lado' : ''}`

/** Pasa la rutina al reproductor: cada serie es un paso con su tiempo estimado; el botón Listo la cierra. */
export const aRutina = (r: RutinaMia, id = 'mia'): Rutina => {
  const pasos: Paso[] = []
  const paso = (nombre: string, como: string, tipo: Paso['tipo'], seg: number, pose: Pose): Paso => ({
    nombre,
    como,
    tipo,
    seg: Math.round(seg),
    pose,
  })
  const porCalentar = (r.calentar * 60) / CALENTAR.length
  for (const [n, c, pose] of CALENTAR) pasos.push(paso(n, c, 'calentar', porCalentar, pose))
  r.bloques.forEach((b) => {
    for (let s = 1; s <= b.series; s++) {
      pasos.push(
        paso(
          `${b.ejercicio.nombre} · ${s}/${b.series}`,
          `${textoDosis(b)}. ${b.ejercicio.como} Deja ${b.rir} en reserva.`,
          'trabajo',
          trabajoDe(b),
          b.ejercicio.pose,
        ),
      )
      if (s < b.series) pasos.push(paso('Descansa', 'Respira. Toma agua si quieres.', 'pausa', b.descanso, 'descansa'))
    }
    pasos.push(paso('Cambia de ejercicio', 'Prepara lo que sigue.', 'pausa', CAMBIO, 'descansa'))
  })
  if (r.cardio) {
    pasos.push(
      paso(
        'Cardio',
        'En la cinta a paso firme con algo de inclinación, o golpes al aire y marcha si no la usas.',
        'trabajo',
        r.cardio * 60,
        'corre',
      ),
    )
  }
  const porEnfriar = (r.enfriar * 60) / ENFRIAR.length
  for (const [n, c, pose] of ENFRIAR) pasos.push(paso(n, c, 'enfriar', porEnfriar, pose))
  const met = r.bloques.length ? r.bloques.reduce((a, b) => a + b.ejercicio.met, 0) / r.bloques.length : 4
  return {
    id,
    nombre: 'Tu rutina de hoy',
    categoria: 'fuerza',
    nivel: 2,
    resumen: r.grupos.join(', '),
    met,
    pasos,
  }
}
