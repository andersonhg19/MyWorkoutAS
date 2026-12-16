/* Contrato común de la caminadora. Las pantallas y el motor de planes solo conocen esto:
   no saben si debajo hay FTMS, FitShow, el simulador o (a futuro) un puente ESP32. */

export type EstadoCinta = 'detenida' | 'cuenta' | 'corriendo' | 'frenando' | 'pausada' | 'error' | 'llave'

export type Protocolo = 'ftms' | 'fitshow'

export interface Lectura {
  estado: EstadoCinta
  /** Velocidad que REPORTA la cinta, nunca la que pedimos. */
  velocidad: number
  inclinacion: number
  segundos: number | null
  /** Solo si la cinta la informa en metros confirmados; si no, la sesión integra la velocidad. */
  distanciaM: number | null
  kcal: number | null
  pasos: number | null
  pulso: number | null
  cuentaAtras: number | null
  /** Marca de tiempo local en ms. */
  t: number
}

export interface Limites {
  velMin: number
  velMax: number
  velPaso: number
  inclMin: number
  inclMax: number
  inclPaso: number
  admiteInclinacion: boolean
  /** false = la cinta no informó sus límites y usamos valores prudentes. */
  confirmados: boolean
}

export interface Objetivo {
  velocidad?: number
  inclinacion?: number
}

export interface Cinta {
  readonly nombre: string
  readonly protocolo: Protocolo
  readonly limites: Limites
  readonly ultima: Lectura
  /** false si la cinta rechazó el control: solo se puede leer. */
  readonly controlable: boolean
  iniciar(): Promise<void>
  pausar(): Promise<void>
  /** Prioridad absoluta: vacía la cola e insiste hasta que la cinta confirme. */
  parar(): Promise<void>
  fijar(objetivo: Objetivo): Promise<void>
  desconectar(): void
  alLeer(oyente: (l: Lectura) => void): () => void
  alCortarse(oyente: () => void): () => void
  alDiagnosticar(oyente: (linea: string) => void): () => void
}

/** Un canal de escritura/aviso, independiente de Web Bluetooth para poder probarlo. */
export interface Canal {
  leer(): Promise<Uint8Array>
  escribir(bytes: Uint8Array): Promise<void>
  avisar(oyente: (bytes: Uint8Array) => void): Promise<void>
}

export interface Enlace {
  readonly nombre: string
  /** Canales que se encontraron, para explicar un fallo. */
  readonly vistos?: readonly string[]
  /** UUID corto ("fff2", "2acd"). null si el equipo no lo tiene. */
  canal(corto: string): Canal | null
  alCortarse(oyente: () => void): void
  cerrar(): void
}

export const LIMITES_PRUDENTES: Limites = {
  velMin: 1,
  velMax: 12,
  velPaso: 0.1,
  inclMin: 0,
  inclMax: 0,
  inclPaso: 1,
  admiteInclinacion: false,
  confirmados: false,
}

export const LECTURA_VACIA: Lectura = {
  estado: 'detenida',
  velocidad: 0,
  inclinacion: 0,
  segundos: null,
  distanciaM: null,
  kcal: null,
  pasos: null,
  pulso: null,
  cuentaAtras: null,
  t: 0,
}
