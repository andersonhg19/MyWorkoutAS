import type { Entreno } from '@sesion/plan'

type Cifra = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9
export type IdPlan = `P${Cifra}` | `P1${0 | Cifra}` | 'P20'
export type Nivel = 'nada' | 'poco' | 'regular' | 'activo'
export type Objetivo =
  'habito' | 'peso' | 'resistencia' | 'cinco_k' | 'diez_k' | 'vo2' | 'montana' | 'poco_tiempo' | 'mantener'
export type Zona = 1 | 2 | 3 | 4 | 5

export interface PerfilDeEntreno {
  edad: number
  /** No cambia planes, ritmos ni zonas, a propósito. */
  sexo: 'M' | 'F' | 'X'
  pesoKg: number
  alturaCm: number
  nivel: Nivel
  objetivo: Objetivo
  diasPorSemana: 2 | 3 | 4 | 5
  minutosPorSesion: number
  /** false si hay molestias articulares o la persona prefiere no correr. */
  correPermitido: boolean
  betabloqueante: boolean
  embarazo: boolean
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

/** Lo que hay que tener antes de empezar un plan. */
export interface Requisitos {
  /** Moverse algo cada semana, o entrenar bastante. */
  nivel?: 'poco' | 'activo'
  /** 3 meses de actividad regular, según las preguntas de salud. */
  activo?: boolean
  /** Poder aprender a trotar: menos de 65 años e IMC menor de 30, o trotar ya. */
  puedeTrotar?: boolean
  trota?: boolean
  cincoK?: boolean
  minutos?: number
  /** Reemplaza a `trota` si la persona lo hará caminando. */
  minutosCaminando?: number
  dias?: number
  edadMenorDe?: number
  planDePeso?: boolean
  pulsoNormal?: boolean
}

export interface Plan {
  id: IdPlan
  nombre: string
  paraQuien: string
  semanas: number
  /** Sesiones obligatorias; las opcionales van aparte. */
  sesionesPorSemana: number
  sesionesOpcionales: number
  descargas: number[]
  /** Al terminar vuelve a la semana 1. */
  ciclo: boolean
  queEsperar: string
  usaCarrera: boolean
  nivelMinimo: Nivel
  /** Pendiente de que un profesional del ejercicio lo revise. */
  requiereRevision: boolean
  /** 1 muy suave, 4 exigente. */
  dureza: 1 | 2 | 3 | 4
  pide: Requisitos
  /** Plan al que se baja si falta un requisito; el segundo, si no puede trotar. */
  masSuave: IdPlan
  masSuaveCaminando?: IdPlan
  /** Al terminarlo, el primero de estos que pueda seguir. */
  sigue: IdPlan[]
  /** Desde dónde se retoma tras 8 semanas o más sin entrenar. */
  alVolver: IdPlan
  /** Tras 4 semanas sin entrenar, primero pasa por la base de P4. */
  conBase?: boolean
  calentar: 'corto' | 'largo' | 'trote'
  /** La sesión obligatoria más larga, con calentamiento y enfriamiento. */
  minutosMax: number
  /** De dónde sale y qué tan firme es. */
  respaldo: string
  origen: 'propio' | 'adaptado'
  url?: string
}

/** Cambios sobre lo que dice la tabla. Sin ajuste, se usa la tabla tal cual. */
export interface Ajuste {
  /** Multiplica los tres ritmos. */
  ritmo?: number
  /** Multiplica los minutos del bloque principal. */
  minutos?: number
  topeZona?: Zona
  maxMinutos?: number
  /** No recorta P5: ahí solo avisa. */
  maxKmCarrera?: number
}

export interface SesionDePlan extends Entreno {
  plan: { id: IdPlan; semana: number; sesion: number; descarga: boolean; opcional: boolean }
  /** Minutos de la tabla con el ajuste aplicado, antes de compensar los límites de la cinta. */
  minutosPrevistos: number
  /** De 0 a 10, para comparar con lo que la persona diga al terminar. */
  esfuerzoPrevisto: number
  kmCarrera: number
  /** La cinta no alcanza la intensidad pedida: manda el esfuerzo. */
  limitadaPorCinta: boolean
  avisos: string[]
}
