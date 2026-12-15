import type { Entreno } from '@sesion/plan'

export type IdPlan = 'P1' | 'P2' | 'P3' | 'P4' | 'P5' | 'P6' | 'P7' | 'P8'
export type Nivel = 'nada' | 'poco' | 'regular' | 'activo'
export type Objetivo = 'habito' | 'peso' | 'resistencia' | 'cinco_k' | 'vo2' | 'mantener'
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
