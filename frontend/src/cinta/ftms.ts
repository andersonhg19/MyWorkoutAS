/* FTMS (Fitness Machine Service 0x1826), el estándar de Bluetooth. Lectura y control.
   Estructura del punto de control portada de StrideFree (MIT); ver NOTICIAS.md. */
import { CintaBase } from './base'
import { Canal, Enlace, EstadoCinta, LECTURA_VACIA, Lectura, Objetivo, Protocolo } from './tipos'

const ESPERA_RESPUESTA_MS = 1500
export const FTMS_OK = 0x01
const FTMS_SIN_PERMISO = 0x05

export type DatosFtms = Partial<
  Pick<Lectura, 'velocidad' | 'inclinacion' | 'segundos' | 'distanciaM' | 'kcal' | 'pulso'>
>

export const leerDatosFtms = (b: Uint8Array): DatosFtms => {
  if (b.length < 2) return {}
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength)
  const banderas = v.getUint16(0, true)
  const tiene = (n: number) => (banderas & (1 << n)) !== 0
  let i = 2
  const d: DatosFtms = {}
  /** Avanza `n` bytes; si el paquete viene corto devuelve -1 y ya no se lee nada más. */
  const tomar = (n: number) => {
    const desde = i
    i += n
    return i <= b.length ? desde : -1
  }
  let p: number
  if (!tiene(0) && (p = tomar(2)) >= 0) d.velocidad = v.getUint16(p, true) / 100
  if (tiene(1)) tomar(2)
  if (tiene(2) && (p = tomar(3)) >= 0) d.distanciaM = v.getUint16(p, true) | (b[p + 2] << 16)
  if (tiene(3) && (p = tomar(4)) >= 0) d.inclinacion = v.getInt16(p, true) / 10
  if (tiene(4)) tomar(4)
  if (tiene(5)) tomar(1)
  if (tiene(6)) tomar(1)
  if (tiene(7) && (p = tomar(5)) >= 0) {
    const k = v.getUint16(p, true)
    if (k !== 0xffff) d.kcal = k
  }
  if (tiene(8) && (p = tomar(1)) >= 0) d.pulso = b[p] || null
  if (tiene(9)) tomar(1)
  if (tiene(10) && (p = tomar(2)) >= 0) d.segundos = v.getUint16(p, true)
  return d
}

const u16 = (n: number) => [n & 0xff, (n >> 8) & 0xff]

export class CintaFtms extends CintaBase {
  readonly protocolo: Protocolo = 'ftms'
  private control: Canal | null = null
  private turno: Promise<unknown> = Promise.resolve()
  private epoca = 0
  private esperando: { op: number; resolver: (r: number | null) => void } | null = null
  private concedido = false
  private estado: EstadoCinta = 'detenida'
  private datos: DatosFtms = {}
  /** En qué queda la cinta cuando termine de frenar. */
  private alFrenar: EstadoCinta = 'detenida'

  private constructor(private enlace: Enlace) {
    super(enlace.nombre)
  }

  static async conectar(enlace: Enlace): Promise<CintaFtms | null> {
    const datos = enlace.canal('2acd')
    if (!datos) return null
    const c = new CintaFtms(enlace)
    enlace.alCortarse(() => c.cortada())
    await c.leerLimites()
    await datos.avisar((b) => c.recibirDatos(b))
    const eventos = enlace.canal('2ada')
    await eventos?.avisar((b) => c.recibirEvento(b)).catch(() => undefined)
    c.control = enlace.canal('2ad9')
    if (!c.control) c.controlable = false
    else {
      await c.control.avisar((b) => c.recibirRespuesta(b)).catch(() => undefined)
      await c.encolar(() => c.pedirControl())
    }
    return c
  }

  private async leerLimites() {
    const leer = async (corto: string) => {
      const canal = this.enlace.canal(corto)
      const b = canal ? await canal.leer().catch(() => null) : null
      return b && b.length >= 6 ? new DataView(b.buffer, b.byteOffset, b.byteLength) : null
    }
    const v = await leer('2ad4')
    if (v && v.getUint16(2, true) > 0) {
      this.limites = {
        ...this.limites,
        velMin: Math.max(0.5, v.getUint16(0, true) / 100),
        velMax: v.getUint16(2, true) / 100,
        velPaso: Math.max(0.1, v.getUint16(4, true) / 100),
        confirmados: true,
      }
    }
    const i = await leer('2ad5')
    if (i) {
      const inclMax = i.getInt16(2, true) / 10
      this.limites = {
        ...this.limites,
        inclMin: i.getInt16(0, true) / 10,
        inclMax,
        inclPaso: Math.max(0.1, i.getUint16(4, true) / 10),
        admiteInclinacion: inclMax > 0,
      }
    }
  }

  private recibirDatos(b: Uint8Array) {
    /* Un mismo instante puede venir repartido en varios paquetes: se van fundiendo. */
    this.datos = { ...this.datos, ...leerDatosFtms(b) }
    const v = this.datos.velocidad ?? 0
    if (v > 0 && this.estado !== 'frenando') this.estado = 'corriendo'
    if (v === 0 && (this.estado === 'corriendo' || this.estado === 'frenando')) {
      this.estado = this.alFrenar
      this.alFrenar = 'detenida'
    }
    this.emitir()
  }

  private recibirEvento(b: Uint8Array) {
    const andando = (this.datos.velocidad ?? 0) > 0
    if (b[0] === 0x02) this.frenarHacia(b[1] === 0x02 ? 'pausada' : 'detenida', andando)
    else if (b[0] === 0x03) this.frenarHacia('llave', andando)
    else if (b[0] === 0x04) this.estado = andando ? 'corriendo' : 'cuenta'
    else if (b[0] === 0xff) this.concedido = false
    else return
    this.emitir()
  }

  private frenarHacia(destino: EstadoCinta, andando: boolean) {
    this.alFrenar = destino
    this.estado = andando ? 'frenando' : destino
  }

  private emitir() {
    const { estado, datos } = this
    const quieta = estado === 'pausada' || estado === 'llave' || estado === 'cuenta'
    this.publicar({
      ...LECTURA_VACIA,
      ...datos,
      velocidad: quieta ? 0 : (datos.velocidad ?? 0),
      inclinacion: datos.inclinacion ?? 0,
      estado,
      t: Date.now(),
    })
  }

  private recibirRespuesta(b: Uint8Array) {
    if (b.length >= 3 && b[0] === 0x80 && this.esperando?.op === b[1]) this.esperando.resolver(b[2])
  }

  private encolar<T>(tarea: () => Promise<T>): Promise<T> {
    const r = this.turno.then(tarea)
    this.turno = r.catch((e) => this.anotar(`FTMS: ${String(e)}`))
    return r
  }

  private async mandar(bytes: number[]): Promise<number | null> {
    const control = this.control
    if (!control || !this.viva) return null
    const respuesta = new Promise<number | null>((resolver) => {
      const reloj = setTimeout(() => fin(null), ESPERA_RESPUESTA_MS)
      const fin = (r: number | null) => {
        clearTimeout(reloj)
        this.esperando = null
        resolver(r)
      }
      this.esperando = { op: bytes[0], resolver: fin }
    })
    try {
      await control.escribir(Uint8Array.from(bytes))
    } catch (e) {
      this.esperando?.resolver(null)
      throw e
    }
    return respuesta
  }

  private async pedirControl() {
    const r = await this.mandar([0x00])
    /* Hay cintas que nunca responden: el silencio se toma como permiso y se comprueba con las lecturas. */
    this.concedido = r === null || r === FTMS_OK
    if (!this.concedido) this.anotar(`FTMS negó el control (código ${r})`)
    this.controlable = this.concedido
  }

  private orden(bytes: number[], urgente = false): Promise<void> {
    if (urgente) {
      /* Las órdenes anteriores que sigan en cola quedan anuladas y no se espera la respuesta en curso. */
      this.epoca += 1
      this.esperando?.resolver(null)
    }
    const epoca = this.epoca
    return this.encolar(async () => {
      if (epoca !== this.epoca) return
      if (!this.concedido && !urgente) await this.pedirControl()
      let r = await this.mandar(bytes)
      if (r === FTMS_SIN_PERMISO && epoca === this.epoca) {
        await this.pedirControl()
        r = await this.mandar(bytes)
      }
      if (r !== null && r !== FTMS_OK) this.anotar(`FTMS rechazó la orden 0x${bytes[0].toString(16)} (código ${r})`)
    })
  }

  protected enviarInicio() {
    return this.orden([0x07])
  }
  protected enviarPausa() {
    /* Por si la cinta no avisa del cambio de estado. */
    this.alFrenar = 'pausada'
    return this.orden([0x08, 0x02])
  }
  protected enviarParada() {
    this.alFrenar = 'detenida'
    return this.orden([0x08, 0x01], true)
  }
  protected async enviarObjetivo(o: Objetivo) {
    if (o.velocidad !== undefined) await this.orden([0x02, ...u16(Math.round(o.velocidad * 100))])
    if (o.inclinacion !== undefined) await this.orden([0x03, ...u16(Math.round(o.inclinacion * 10) & 0xffff)])
  }

  protected cerrar() {
    this.enlace.cerrar()
  }
}
