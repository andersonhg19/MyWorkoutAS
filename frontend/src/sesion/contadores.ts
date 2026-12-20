/* Los contadores de la propia caminadora (tiempo, distancia, kcal, pasos). Son la verdad: es lo que la persona ve en la
   máquina, y siguen contando aunque el teléfono duerma la página. Aquí se suman por diferencias, porque la máquina los
   pone en cero al parar y porque la app puede llegar con la banda ya andando. */
import type { Lectura } from '@cinta'

const CLAVES = ['segundos', 'distanciaM', 'kcal', 'pasos'] as const
type Clave = (typeof CLAVES)[number]
export type Cuenta = Record<Clave, number>
/** Lo último que se leyó de la máquina en un entreno anterior: para no contarlo dos veces. */
export interface Visto extends Cuenta {
  t: number
}

/** Lo más que puede avanzar cada contador por segundo, y un margen por su redondeo. */
const TOPE: Record<Clave, [number, number]> = {
  segundos: [1, 3],
  distanciaM: [7, 110],
  kcal: [0.6, 3],
  pasos: [4, 20],
}
const TOLERA_S = 30
const CERO = (): Cuenta => ({ segundos: 0, distanciaM: 0, kcal: 0, pasos: 0 })

export class LibroDeCinta {
  readonly total = CERO()
  private previa: Partial<Cuenta> = {}
  private cambioEn: Partial<Cuenta> = {}
  private empezado = false

  constructor(private visto: Visto | null = null) {}

  /** @return cuánto sumó cada contador desde la lectura anterior; null = la máquina no lo informa. */
  leer(l: Lectura, t: number): Record<Clave, number | null> {
    const suma: Record<Clave, number | null> = { segundos: null, distanciaM: null, kcal: null, pasos: null }
    const primera = !this.empezado
    const base = primera ? this.baseDe(l, t) : null
    for (const k of CLAVES) {
      const v = l[k]
      if (v === null) continue
      const antes = this.previa[k] ?? (primera && base ? base[k] : v)
      const dt = this.previa[k] === undefined ? Infinity : (t - (this.cambioEn[k] ?? t)) / 1000
      const [porSegundo, margen] = TOPE[k]
      const tope = dt * porSegundo + margen
      /* Si baja, la máquina empezó de cero: cuenta lo nuevo. Un contador que va hacia atrás (programa) no suma. */
      const d = v >= antes ? v - antes : v
      const creible = d <= tope
      suma[k] = creible ? d : 0
      this.total[k] += suma[k] ?? 0
      if (this.previa[k] !== v) this.cambioEn[k] = t
      this.previa[k] = v
    }
    this.empezado = true
    return suma
  }

  /** Dónde iba cada contador, para el siguiente entreno. null si la máquina no informa el tiempo. */
  ultimo(t: number): Visto | null {
    if (this.previa.segundos === undefined) return null
    return { ...CERO(), ...this.previa, t }
  }

  /** La app llegó con la banda andando: ese rato también es del entreno, salvo lo que ya contó uno anterior. */
  private baseDe(l: Lectura, t: number): Cuenta | null {
    if (l.velocidad <= 0 || l.segundos === null) return null
    const v = this.visto
    const mismo = v && l.segundos >= v.segundos && l.segundos - v.segundos <= (t - v.t) / 1000 + TOLERA_S
    return mismo ? v : CERO()
  }
}

/** La cifra de la máquina si es creíble frente a la estimada (unas cintas mandan kcal en décimas); si no, null. */
export const deLaCinta = (maquina: number, estimada: number, desde: number, veces: number): number | null => {
  if (maquina <= 0 || estimada < desde) return null
  for (const v of [maquina, maquina / 10]) if (v >= estimada / veces && v <= estimada * veces) return v
  return null
}
