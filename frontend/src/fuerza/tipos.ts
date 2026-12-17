/*
 * Tipos de la fuerza por programas: biblioteca de ejercicios, catálogo de programas, sesión armada y progreso.
 *
 * Idea general (igual que los planes de la caminadora): la persona ELIGE un programa de un catálogo citado,
 * filtrando por lugar, nivel, objetivo e intensidad. Las herramientas se eligen UNA VEZ al empezar el
 * programa. Cada sesión tiene huecos por patrón de movimiento y aquí se resuelven con el mejor ejercicio
 * disponible para esas herramientas y ese nivel.
 */

export type Lugar = 'casa' | 'gimnasio'
export type NivelPersona = 'principiante' | 'intermedio' | 'avanzado'
/** Dificultad técnica del ejercicio, de 1 (primer día) a 5 (avanzado). Ordena las escaleras. */
export type Dificultad = 1 | 2 | 3 | 4 | 5

export type ImplementoCasa =
  | 'banda'
  | 'minibanda'
  | 'mancuernas'
  | 'kettlebell'
  | 'colchoneta'
  | 'rueda'
  | 'silla'
  | 'banco'
  | 'escalon'
  | 'barra_dominadas'

export type ImplementoGimnasio =
  | 'barra'
  | 'rack'
  | 'polea'
  | 'jalon'
  | 'remo_sentado'
  | 'prensa'
  | 'hack'
  | 'smith'
  | 'maquina_extension'
  | 'maquina_curl_femoral'
  | 'maquina_pecho'
  | 'maquina_hombro'
  | 'maquina_gemelo'
  | 'maquina_hip_thrust'
  | 'abductora'
  | 'aductora'
  | 'banco_hiperextension'
  | 'paralelas'

export type Implemento = ImplementoCasa | ImplementoGimnasio

export type Region = 'pierna_gluteo' | 'pecho' | 'espalda' | 'hombro' | 'brazos' | 'core'

export type Musculo =
  | 'gluteo_mayor'
  | 'gluteo_medio'
  | 'cuadriceps'
  | 'isquios'
  | 'aductores'
  | 'gemelos'
  | 'pecho'
  | 'dorsal'
  | 'espalda_media'
  | 'trapecio'
  | 'deltoides_anterior'
  | 'deltoides_lateral'
  | 'deltoides_posterior'
  | 'biceps'
  | 'triceps'
  | 'antebrazo'
  | 'recto_abdominal'
  | 'oblicuos'
  | 'transverso'
  | 'lumbar'
  | 'flexores_cadera'

/** Patrón de movimiento: es lo que pide cada hueco de una sesión. */
export type Patron =
  | 'sentadilla'
  | 'unilateral'
  | 'bisagra'
  | 'puente'
  | 'abduccion'
  | 'aduccion'
  | 'femoral'
  | 'cuadriceps'
  | 'gemelo'
  | 'empuje_h'
  | 'empuje_v'
  | 'traccion_h'
  | 'traccion_v'
  | 'hombro'
  | 'biceps'
  | 'triceps'
  | 'antiextension'
  | 'antirrotacion'
  | 'flexion_tronco'
  | 'lumbar'

/** Cuánto exige a la rodilla: 'baja' casi nada (puente, tren superior), 'alta' flexión profunda con carga. */
export type CargaRodilla = 'baja' | 'media' | 'alta'

export interface Tecnica {
  /** Cómo colocarse y qué buscar (la máquina, el implemento, el espacio). */
  preparacion: string
  /** De 3 a 6 frases cortas, una acción por frase, tal como se dirían en voz alta. */
  pasos: string[]
  /** De 2 a 4 errores frecuentes, cada uno con su corrección. */
  errores: string[]
  seguridad: string
  respiracion: string
}

export interface ImagenEjercicio {
  /** free-exercise-db (yuhonas), dominio público (Unlicense). */
  fuente: 'free-exercise-db'
  /** Carpeta del ejercicio en esa base. */
  idFuente: string
  /** 'exacta': mismo movimiento y mismo implemento. 'parecida': mismo gesto con otra carga o apoyo. */
  fidelidad: 'exacta' | 'parecida'
  /** Qué cambia respecto a la foto, si es parecida. */
  nota?: string
}

export interface Ejercicio {
  id: string
  nombre: string
  patron: Patron
  region: Region
  musculos: { principales: Musculo[]; secundarios: Musculo[] }
  /** Alternativas: basta con tener TODOS los de una de ellas. [[]] = solo el cuerpo. */
  implementos: Implemento[][]
  lugares: Lugar[]
  nivel: Dificultad
  rodilla: CargaRodilla
  tipo: 'reps' | 'tiempo'
  /** Las repeticiones o segundos son por lado. */
  porLado: boolean
  /** Monoarticular o de aislamiento: va en huecos de accesorio, no de principal. */
  aislado: boolean
  /** Se hace tumbado o de rodillas en el suelo (cuesta a quien le cuesta bajar y subir del suelo). */
  enSuelo: boolean
  /** MET del Compendio de Actividades Físicas 2024 y su código. */
  met: number
  codigoMet: string
  tecnica: Tecnica
  /** Peldaño más fácil y más difícil de la misma escalera (ids de esta biblioteca), o null. */
  regresion: string | null
  progresion: string | null
  imagen: ImagenEjercicio | null
}

/* MET del Compendio 2024 (Herrmann et al., pacompendium.com, ejercicio de acondicionamiento). */
export const MET = {
  /** 02054 Fuerza, varios ejercicios, 8-15 repeticiones a resistencia variada. */
  pesas: { met: 3.5, codigo: '02054' },
  /** 02052 Fuerza con sentadilla o peso muerto. */
  sentadillaPesoMuerto: { met: 5.0, codigo: '02052' },
  /** 02056 Ejercicios con el peso del cuerpo (sentadilla, zancada, flexión, abdominal), general. */
  cuerpo: { met: 3.0, codigo: '02056' },
  /** 02022 Calistenia (flexiones, dominadas, zancadas), esfuerzo moderado. */
  calistenia: { met: 3.8, codigo: '02022' },
  /** 02024 Calistenia ligera (abdominales, plancha). */
  core: { met: 2.8, codigo: '02024' },
  /** 02058 Balanceo con kettlebell. */
  swing: { met: 9.8, codigo: '02058' },
  /** 02035 Circuito, esfuerzo moderado. */
  circuito: { met: 5.0, codigo: '02035' },
  /** 02032 Circuito con el peso del cuerpo. */
  circuitoCuerpo: { met: 6.0, codigo: '02032' },
} as const

type MetClave = keyof typeof MET

export interface DatosEjercicio extends Omit<
  Ejercicio,
  'porLado' | 'aislado' | 'enSuelo' | 'tipo' | 'met' | 'codigoMet' | 'lugares'
> {
  lugares?: Lugar[]
  tipo?: Ejercicio['tipo']
  porLado?: boolean
  aislado?: boolean
  enSuelo?: boolean
  /** Fila del Compendio; por defecto 'pesas'. */
  gasto?: MetClave
}

const SOLO_GIMNASIO: Implemento[] = [
  'barra',
  'rack',
  'polea',
  'jalon',
  'remo_sentado',
  'prensa',
  'hack',
  'smith',
  'maquina_extension',
  'maquina_curl_femoral',
  'maquina_pecho',
  'maquina_hombro',
  'maquina_gemelo',
  'maquina_hip_thrust',
  'abductora',
  'aductora',
  'banco_hiperextension',
  'paralelas',
]

export const esDeGimnasio = (i: Implemento): boolean => SOLO_GIMNASIO.includes(i)

/**
 * Construye un ejercicio con valores por defecto. Si no se dicen los lugares: en el gimnasio siempre se
 * puede, y en casa solo si alguna alternativa no pide nada exclusivo del gimnasio.
 */
export const ej = (d: DatosEjercicio): Ejercicio => {
  const { gasto = 'pesas', lugares, tipo, porLado, aislado, enSuelo, ...resto } = d
  const enCasa = d.implementos.some((alt) => alt.every((i) => !esDeGimnasio(i)))
  return {
    ...resto,
    lugares: lugares ?? (enCasa ? ['casa', 'gimnasio'] : ['gimnasio']),
    tipo: tipo ?? 'reps',
    porLado: porLado ?? false,
    aislado: aislado ?? false,
    enSuelo: enSuelo ?? false,
    met: MET[gasto].met,
    codigoMet: MET[gasto].codigo,
  }
}
