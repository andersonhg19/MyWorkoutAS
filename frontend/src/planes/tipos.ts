import type { Entreno } from '@sesion/plan'

export type IdPlan =
  | 'primeros-pasos'
  | 'cuesta-amable'
  | 'quemar-grasa'
  | 'intervalos-3-3'
  | '4x4-cuesta'
  | '12-3-30'
  | 'paseo-comida'
  | 'mantener-peso'
  | 'salud-oms'
  | 'cero-a-5k'
  | 'correr-caminar'
  | '5k-mejor'
  | '10k'
  | 'media-maraton'
  | '4x4-vo2'
  | '10x1-cuesta'
  | 'mochila-en-cuesta'

export type NivelPlan = 'principiante' | 'intermedio' | 'avanzado'
export type Objetivo =
  'peso' | 'salud' | 'empezar_a_correr' | 'cinco_k' | 'diez_k' | 'media' | 'vo2' | 'mantener' | 'glucosa'
export type TipoPlan = 'caminar' | 'correr'
export type Sexo = 'M' | 'F' | 'X'
export type Zona = 1 | 2 | 3 | 4 | 5
export type Evidencia = 'alta' | 'media' | 'baja'
export type Origen = 'publicado' | 'adaptado' | 'propio'
/** Clases de intensidad del ACSM (Garber 2011). Es la más alta que pide el nivel más suave del plan. */
export type Intensidad = 'ligera' | 'moderada' | 'vigorosa'

export interface Fuente {
  cita: string
  url: string
  tipo: 'guia' | 'metaanalisis' | 'revision' | 'ensayo' | 'programa' | 'convencion'
}

/** Lo que conviene poder hacer antes de empezar. El chequeo es para preguntarlo con un toque. */
export interface Requisito {
  texto: string
  chequeo?: Chequeo
}
export interface Chequeo {
  actividad: 'caminar' | 'correr'
  minutosSeguidos: number
  vecesPorSemana?: number
}
/** Lo que la persona dice que puede hacer hoy. */
export interface Capacidad {
  caminarMin?: number
  correrMin?: number
  vecesPorSemana?: number
}

export interface DetalleNivel {
  /** Sesiones obligatorias; las opcionales van aparte. */
  sesionesPorSemana: number
  sesionesOpcionales: number
  /** Duración de las sesiones obligatorias, con calentamiento y enfriamiento. */
  minutos: [number, number]
  requisito: Requisito | null
}

export interface Plan {
  /** Estable: se guarda en el perfil. */
  id: IdPlan
  nombre: string
  resumen: string
  objetivos: Objetivo[]
  tipo: TipoPlan
  niveles: NivelPlan[]
  porNivel: Partial<Record<NivelPlan, DetalleNivel>>
  semanas: number
  /** Mínimo y máximo entre niveles. */
  sesionesPorSemana: [number, number]
  minutos: [number, number]
  queEsperar: string
  intensidad: Intensidad
  fuentes: Fuente[]
  evidencia: Evidencia
  origen: Origen
  /** Qué cambiamos frente a la fuente. */
  adaptacion: string
  /** Texto de licencia que hay que mostrar con el plan. */
  atribucion?: string
  aviso?: string
  /** Semanas más suaves, para asimilar. */
  descargas: number[]
  /** Al terminar vuelve a la semana 1. */
  ciclo: boolean
  calentar: 'corto' | 'largo' | 'ninguno'
}

/** Lo que el generador necesita saber de la persona. No decide qué plan: eso lo elige ella. */
export interface PerfilDeEntreno {
  edad: number
  /** Cambia los ritmos de referencia y el tope de esfuerzo del nivel. */
  sexo: Sexo
  pesoKg: number
  alturaCm: number
  /** false con dolor o lesión: lo que es trote se hace caminando. */
  correPermitido: boolean
  betabloqueante: boolean
  embarazo: boolean
  /** Su tiempo: recorta sesiones, no elige plan. */
  diasPorSemana: number
  minutosPorSesion: number
  /** km/h medidos por la persona. Sin ellos, los de referencia de su nivel. */
  ritmoCaminar?: number
  ritmoTrotar?: number
  ritmo5k?: number
}

/** El mínimo entre la máquina y lo que la persona eligió. */
export interface LimitesDeUso {
  velMin: number
  velMax: number
  inclMax: number
}

/** Cambios sobre lo que dice la tabla. Sin ajuste, se usa la tabla tal cual. */
export interface Ajuste {
  /** Multiplica los tres ritmos. */
  ritmo?: number
  /** Puntos de cuesta que se suman a los tramos de trabajo al caminar. */
  inclExtra?: number
  /** Multiplica los minutos del bloque principal. */
  minutos?: number
  topeZona?: Zona
  maxMinutos?: number
  /** No recorta «De cero a 5 km»: ahí solo avisa. */
  maxKmCarrera?: number
}

export interface Hecha {
  sesion: number
  previstos: number
  minutos: number
  km: number
  diferencia: number
  dolor: number
}

/** Lo que se guarda en el perfil. Un id desconocido (por ejemplo, de la versión anterior) es «sin plan». */
export interface EstadoPlan {
  id: IdPlan
  nivel: NivelPlan
  semana: number
  hechas: Hecha[]
  /** Último entreno del plan, AAAA-MM-DD. */
  ultima: string
}

export interface SesionDePlan extends Entreno {
  plan: { id: IdPlan; nivel: NivelPlan; semana: number; sesion: number; descarga: boolean; opcional: boolean }
  /** Minutos de la tabla con el ajuste aplicado, antes de compensar los límites de la cinta. */
  minutosPrevistos: number
  /** De 0 a 10, para comparar con lo que la persona diga al terminar. */
  esfuerzoPrevisto: number
  kmCarrera: number
  /** MET máximos del nivel y los más altos de la sesión (ecuaciones ACSM). */
  topeMet: number
  metMax: number
  /** La cinta no alcanza la intensidad pedida: manda el esfuerzo. */
  limitadaPorCinta: boolean
  /** Algún tramo se bajó para no pasar el tope del nivel. */
  recortadaPorNivel: boolean
  avisos: string[]
}
