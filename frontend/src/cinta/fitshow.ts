import { CintaBase } from './base'
import { Canal, Enlace, Objetivo, Protocolo } from './tipos'
import { Ensamblador, FS, FS_CONTROL, FS_INFO, armarTrama, conSigno, leerEstado } from './tramasFitshow'

const LATIDO_MS = 250
const ESPERA_PAUSA_MS = 1500
const MILLA = 1.60934

export class CintaFitshow extends CintaBase {
  readonly protocolo: Protocolo = 'fitshow'
  private cola: number[][] = []
  private escribiendo = false
  private vuelta = 0
  private reloj: ReturnType<typeof setInterval> | null = null
  private relojPausa: ReturnType<typeof setTimeout> | null = null
  private ensamblador = new Ensamblador()

  private constructor(
    private enlace: Enlace,
    private tx: Canal,
    private factor: number,
  ) {
    super(enlace.nombre)
  }

  static async conectar(enlace: Enlace, opciones: { millas?: boolean } = {}): Promise<CintaFitshow | null> {
    const parejas = [
      ['fff2', 'fff1'],
      ['ffe1', 'ffe4'],
      ['ae01', 'ae02'],
    ]
    for (const [escribe, avisa] of parejas) {
      const tx = enlace.canal(escribe)
      const rx = enlace.canal(avisa)
      if (!tx || !rx) continue
      const c = new CintaFitshow(enlace, tx, opciones.millas ? MILLA : 1)
      enlace.alCortarse(() => c.cortada())
      await rx.avisar((b) => c.recibir(b))
      c.arrancar()
      return c
    }
    return null
  }

  private arrancar() {
    const f = new Date()
    this.cola.push(
      [
        FS.INFO,
        FS_INFO.MODELO,
        f.getFullYear() - 2000,
        f.getMonth() + 1,
        f.getDate(),
        f.getHours(),
        f.getMinutes(),
        f.getSeconds(),
      ],
      [FS.INFO, FS_INFO.VELOCIDAD],
      [FS.INFO, FS_INFO.INCLINACION],
    )
    this.reloj = setInterval(() => void this.latir(), LATIDO_MS)
  }

  /** Una escritura a la vez. Si no hay órdenes, pregunta el estado cada 0,5 s. */
  private async latir() {
    if (this.escribiendo || !this.viva) return
    this.vuelta += 1
    const carga = this.cola.shift() ?? (this.vuelta % 2 === 0 ? [FS.ESTADO] : null)
    if (!carga) return
    this.escribiendo = true
    try {
      await this.tx.escribir(armarTrama(carga))
    } catch (e) {
      this.anotar(`Escritura falló: ${String(e)}`)
    } finally {
      this.escribiendo = false
    }
  }

  private recibir(bytes: Uint8Array) {
    for (const p of this.ensamblador.recibir(bytes)) {
      if (p[0] === FS.INFO) this.recibirInfo(p)
      else {
        const l = leerEstado(p, Date.now(), this.factor)
        if (l) this.publicar(l)
      }
    }
  }

  private recibirInfo(p: Uint8Array) {
    if (p.length < 4) return
    if (p[1] === FS_INFO.VELOCIDAD && p[2] > 0) {
      const velMax = Number(((p[2] / 10) * this.factor).toFixed(1))
      const velMin = Math.min(velMax, Math.max(0.5, Number(((p[3] / 10) * this.factor).toFixed(1))))
      this.limites = { ...this.limites, velMax, velMin, confirmados: true }
    }
    if (p[1] === FS_INFO.INCLINACION) {
      const inclMax = conSigno(p[2])
      this.limites = { ...this.limites, inclMax, inclMin: conSigno(p[3]), admiteInclinacion: inclMax > 0 }
    }
  }

  protected async enviarInicio() {
    this.cola.push([FS.CONTROL, FS_CONTROL.INICIAR, 0, 0, 0, 0, 0, 0, 0, 0])
  }

  protected async enviarPausa() {
    this.quitarObjetivos()
    this.cola.push([FS.CONTROL, FS_CONTROL.PAUSA_V5])
    /* La orden de pausa cambió entre versiones del módulo: si la nueva no hace efecto, va la antigua. */
    this.relojPausa = setTimeout(() => {
      if (this.viva && this.ultima.estado === 'corriendo') this.cola.push([FS.CONTROL, FS_CONTROL.PAUSA_V1])
    }, ESPERA_PAUSA_MS)
  }

  protected async enviarParada() {
    if (this.relojPausa) clearTimeout(this.relojPausa)
    this.cola = [[FS.CONTROL, FS_CONTROL.PARAR]]
    void this.latir()
  }

  protected async enviarObjetivo(o: Objetivo) {
    /* FitShow manda las dos cifras juntas: la que no cambia se toma de lo que la cinta reporta. */
    const v = o.velocidad ?? this.ultima.velocidad
    const i = o.inclinacion ?? this.ultima.inclinacion
    const yaEnCola = this.cola.find((c) => c[0] === FS.CONTROL && c[1] === FS_CONTROL.OBJETIVO)
    this.quitarObjetivos()
    const vByte = o.velocidad === undefined && yaEnCola ? yaEnCola[2] : Math.round((v / this.factor) * 10)
    const iByte = o.inclinacion === undefined && yaEnCola ? yaEnCola[3] : Math.round(i) & 0xff
    this.cola.push([FS.CONTROL, FS_CONTROL.OBJETIVO, Math.min(255, vByte), iByte])
  }

  private quitarObjetivos() {
    this.cola = this.cola.filter((c) => !(c[0] === FS.CONTROL && c[1] === FS_CONTROL.OBJETIVO))
  }

  protected cerrar() {
    this.enlace.cerrar()
  }

  protected apagar() {
    super.apagar()
    if (this.reloj) clearInterval(this.reloj)
    if (this.relojPausa) clearTimeout(this.relojPausa)
    this.cola = []
  }
}
