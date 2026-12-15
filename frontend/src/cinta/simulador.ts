/* Caminadora de mentira que habla FTMS o FitShow byte a byte. Sirve para la demo y para las pruebas:
   el driver que se prueba aquí es exactamente el que usa la cinta real. */
import { Canal, Enlace } from './tipos'
import { abrirTrama, armarTrama } from './tramasFitshow'

const PASO_MS = 250

export interface OpcionesSimulador {
  protocolos?: ('ftms' | 'fitshow')[]
  cuentaMs?: number
  negarControl?: boolean
  /** Ignora los cambios de velocidad que lleguen mientras sea > 0 (cada uno descuenta 1). */
  ordenesSordas?: number
  soloPausaVieja?: boolean
  /** Velocidad con la que arranca la banda, y cuánto tiempo tira las órdenes mientras llega a ella. */
  arranque?: number
  sordaAlArrancarMs?: number
}

export class SimuladorCinta implements Enlace {
  readonly nombre = 'Cinta de prueba'
  velocidad = 0
  inclinacion = 0
  objetivoV = 1
  objetivoI = 0
  estado = 0
  segundos = 0
  distancia = 0
  ordenes: string[] = []
  private restaCuenta = 0
  private restaSorda = 0
  private oyentes = new Map<string, (b: Uint8Array) => void>()
  private corte: (() => void) | null = null
  private reloj: ReturnType<typeof setInterval>
  private abierta = true
  private sordas: number

  constructor(private op: OpcionesSimulador = {}) {
    this.sordas = op.ordenesSordas ?? 0
    this.reloj = setInterval(() => this.avanzar(), PASO_MS)
  }

  canal(corto: string): Canal | null {
    const p = this.op.protocolos ?? ['ftms', 'fitshow']
    const existe =
      (p.includes('ftms') && ['2acd', '2ada', '2ad9', '2ad4', '2ad5'].includes(corto)) ||
      (p.includes('fitshow') && ['fff1', 'fff2'].includes(corto))
    if (!existe) return null
    return {
      leer: async () => {
        if (corto === '2ad4') return Uint8Array.from([100, 0, 0x78, 0x05, 10, 0]) // 1,0 a 14,0 cada 0,1
        if (corto === '2ad5') return Uint8Array.from([0, 0, 150, 0, 10, 0]) // 0 a 15 cada 1
        return new Uint8Array()
      },
      escribir: async (b) => {
        if (!this.abierta) throw new Error('desconectada')
        if (corto === '2ad9') this.recibirFtms(b)
        if (corto === 'fff2') this.recibirFitshow(b)
      },
      avisar: async (o) => void this.oyentes.set(corto, o),
    }
  }

  alCortarse(o: () => void) {
    this.corte = o
  }

  cerrar() {
    this.abierta = false
    clearInterval(this.reloj)
  }

  /* --- Cosas que hace una persona junto a la máquina --- */
  perderConexion() {
    this.cerrar()
    this.corte?.()
  }
  arrancarDesdeLaMaquina() {
    this.iniciar()
  }
  tocarConsola(velocidad: number) {
    this.objetivoV = velocidad
  }
  sacarLlave() {
    this.velocidad = 0
    this.estado = 6
    this.enviar('2ada', [0x03])
  }

  private iniciar() {
    if (this.estado === 3) return
    this.estado = 2
    this.restaCuenta = this.op.cuentaMs ?? 3000
    this.objetivoV = this.op.arranque ?? 1
    this.restaSorda = this.op.sordaAlArrancarMs ?? 0
    this.enviar('2ada', [0x04])
  }
  private detener(pausa: boolean) {
    this.estado = this.velocidad > 0 ? 4 : pausa ? 10 : 0
    this.alFrenar = pausa ? 10 : 0
    this.objetivoV = 0
    this.enviar('2ada', [0x02, pausa ? 2 : 1])
  }
  private alFrenar = 0
  private cambiar(v?: number, i?: number) {
    if (this.sordas > 0) {
      this.sordas -= 1
      return
    }
    if (this.estado !== 3 || this.restaSorda > 0) return
    if (v !== undefined) this.objetivoV = v
    if (i !== undefined) this.objetivoI = i
  }

  private recibirFtms(b: Uint8Array) {
    const op = b[0]
    const n = b.length >= 3 ? b[1] | (b[2] << 8) : b[1]
    this.ordenes.push(`ftms:${Array.from(b).join(',')}`)
    const negado = this.op.negarControl
    if (!negado) {
      if (op === 0x07) this.iniciar()
      if (op === 0x08) this.detener(n === 2)
      if (op === 0x02) this.cambiar(n / 100)
      if (op === 0x03) this.cambiar(undefined, n / 10)
    }
    this.enviar('2ad9', [0x80, op, negado ? 5 : 1])
  }

  private recibirFitshow(t: Uint8Array) {
    const p = abrirTrama(t)
    if (!p) return
    if (p[0] === 0x50 && p[1] === 2) this.enviarFs([0x50, 2, 140, 10])
    if (p[0] === 0x50 && p[1] === 3) this.enviarFs([0x50, 3, 15, 0])
    if (p[0] === 0x51) this.enviarEstadoFs()
    if (p[0] !== 0x53) return
    this.ordenes.push(`fs:${Array.from(p).join(',')}`)
    if (p[1] === 1) this.iniciar()
    if (p[1] === 2) this.cambiar(p[2] / 10, p[3])
    if (p[1] === 3) this.detener(false)
    if (p[1] === 6 || (p[1] === 0x0a && !this.op.soloPausaVieja)) this.detener(true)
  }

  private avanzar() {
    if (this.estado === 2) {
      this.restaCuenta -= PASO_MS
      if (this.restaCuenta <= 0) {
        this.estado = 3
        this.velocidad = this.op.sordaAlArrancarMs ? 0.2 : (this.op.arranque ?? 1)
      }
    } else if (this.estado === 3 || this.estado === 4) {
      this.restaSorda -= PASO_MS
      const dif = this.objetivoV - this.velocidad
      this.velocidad = Number((this.velocidad + Math.sign(dif) * Math.min(Math.abs(dif), 0.3)).toFixed(2))
      this.inclinacion +=
        Math.sign(this.objetivoI - this.inclinacion) * Math.min(Math.abs(this.objetivoI - this.inclinacion), 0.5)
      this.segundos += PASO_MS / 1000
      this.distancia += (this.velocidad / 3.6) * (PASO_MS / 1000)
      if (this.estado === 4 && this.velocidad === 0) this.estado = this.alFrenar
    }
    this.enviarDatosFtms()
  }

  private enviarDatosFtms() {
    const v = Math.round(this.velocidad * 100)
    const d = Math.round(this.distancia)
    const i = Math.round(this.inclinacion * 10)
    const s = Math.round(this.segundos)
    this.enviar('2acd', [
      0x0c,
      0x04,
      v & 255,
      v >> 8,
      d & 255,
      (d >> 8) & 255,
      d >> 16,
      i & 255,
      i >> 8,
      0,
      0,
      s & 255,
      s >> 8,
    ])
  }

  private enviarEstadoFs() {
    if (this.estado === 2) return this.enviarFs([0x51, 2, Math.ceil(this.restaCuenta / 1000)])
    if (this.estado === 0 || this.estado === 6) return this.enviarFs([0x51, this.estado])
    const s = Math.round(this.segundos)
    this.enviarFs([
      0x51,
      this.estado,
      Math.round(this.velocidad * 10),
      Math.round(this.inclinacion),
      s & 255,
      s >> 8,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
    ])
  }

  /** Permite a las pruebas inyectar tramas raras. */
  enviarFs(p: number[]) {
    const t = armarTrama(p)
    /* Partida en dos, como llega a veces por BLE. */
    this.oyentes.get('fff1')?.(t.slice(0, 3))
    this.oyentes.get('fff1')?.(t.slice(3))
  }

  private enviar(corto: string, b: number[]) {
    if (this.abierta) this.oyentes.get(corto)?.(Uint8Array.from(b.map((x) => x & 255)))
  }
}
