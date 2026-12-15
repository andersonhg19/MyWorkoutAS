/* Protocolo FitShow: 02 | carga | XOR(carga) | 03. Portado a TypeScript de StrideFree y TreadmillBridge (MIT);
   ver NOTICIAS.md. */
import { EstadoCinta, LECTURA_VACIA, Lectura } from './tipos'

export const FS = { INFO: 0x50, ESTADO: 0x51, CONTROL: 0x53 } as const
export const FS_INFO = { MODELO: 0x00, VELOCIDAD: 0x02, INCLINACION: 0x03 } as const
export const FS_CONTROL = { INICIAR: 0x01, OBJETIVO: 0x02, PARAR: 0x03, PAUSA_V1: 0x06, PAUSA_V5: 0x0a } as const

const CARGA_MAX = 25

const xor = (b: ArrayLike<number>) => Array.from(b).reduce((a, x) => a ^ x, 0)

export const armarTrama = (carga: number[]): Uint8Array => {
  if (carga.length === 0 || carga.length > CARGA_MAX) throw new Error('Carga FitShow fuera de rango')
  const bytes = carga.map((b) => b & 0xff)
  return Uint8Array.from([0x02, ...bytes, xor(bytes), 0x03])
}

export const abrirTrama = (t: Uint8Array): Uint8Array | null => {
  if (t.length < 4 || t[0] !== 0x02 || t[t.length - 1] !== 0x03) return null
  const carga = t.slice(1, -2)
  return xor(carga) === t[t.length - 2] ? carga : null
}

/** Une tramas que llegan partidas por BLE. 0x03 también puede ser un dato: solo cierra si cuadra el XOR. */
export class Ensamblador {
  private buf: number[] = []
  recibir(bytes: Uint8Array): Uint8Array[] {
    const cargas: Uint8Array[] = []
    for (const b of bytes) {
      if (this.buf.length === 0 && b !== 0x02) continue
      this.buf.push(b)
      const carga = b === 0x03 ? abrirTrama(Uint8Array.from(this.buf)) : null
      if (carga) {
        cargas.push(carga)
        this.buf = []
      } else if (this.buf.length >= CARGA_MAX + 3) this.buf = []
    }
    return cargas
  }
}

const ESTADOS: Record<number, EstadoCinta> = {
  0: 'detenida',
  1: 'detenida',
  2: 'cuenta',
  3: 'corriendo',
  4: 'frenando',
  5: 'error',
  6: 'llave',
  10: 'pausada',
}

const u16 = (p: Uint8Array, i: number) => p[i] | (p[i + 1] << 8)
export const conSigno = (b: number) => (b >= 128 ? b - 256 : b)

export const leerEstado = (p: Uint8Array, t: number, factor = 1): Lectura | null => {
  if (p.length < 2 || p[0] !== FS.ESTADO) return null
  const estado = ESTADOS[p[1]]
  if (!estado) return null
  if (estado === 'cuenta') return { ...LECTURA_VACIA, estado, cuentaAtras: p[2] ?? null, t }
  if (p.length < 13) return { ...LECTURA_VACIA, estado, t }
  const andando = estado === 'corriendo' || estado === 'frenando'
  return {
    estado,
    velocidad: andando ? Number(((p[2] / 10) * factor).toFixed(2)) : 0,
    inclinacion: conSigno(p[3]),
    segundos: u16(p, 4),
    distanciaM: null, // bytes 6-7: la unidad cambia según el módulo, no se confía en ella
    kcal: u16(p, 8),
    pasos: u16(p, 10) || null,
    pulso: p[12] || null,
    cuentaAtras: null,
    t,
  }
}
