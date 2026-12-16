import { anotarCinta } from './bitacora'
import { Cinta, LECTURA_VACIA, LIMITES_PRUDENTES, Lectura, Limites, Objetivo, Protocolo } from './tipos'

const INSISTENCIAS_PARAR = 6
const CADA_PARAR_MS = 500
const CADA_OBJETIVO_MS = 2500
const REINTENTOS_OBJETIVO = 2
/** Una cinta recién arrancada anda a su mínimo, o muy cerca. */
const MARGEN_ARRANQUE = 0.3

export const redondearA = (valor: number, paso: number, min: number, max: number): number => {
  const acotado = Math.min(max, Math.max(min, valor))
  const pasos = Math.round((acotado - min) / paso)
  return Math.min(max, Number((min + pasos * paso).toFixed(2)))
}

/** Lo que FTMS y FitShow comparten: oyentes, objetivo pendiente, insistencia del STOP y reintentos.
    Regla de seguridad: cada conexión crea una cinta NUEVA y sin objetivo, así que al reconectar
    jamás se reenvía una velocidad vieja. */
export abstract class CintaBase implements Cinta {
  abstract readonly protocolo: Protocolo
  limites: Limites = { ...LIMITES_PRUDENTES }
  ultima: Lectura = { ...LECTURA_VACIA }
  controlable = true

  protected viva = true
  protected pendiente: Objetivo | null = null
  private parando = false
  private lectores = new Set<(l: Lectura) => void>()
  private cortes = new Set<() => void>()
  private diagnosticos = new Set<(s: string) => void>()
  private relojParar: ReturnType<typeof setInterval> | null = null
  private relojObjetivo: ReturnType<typeof setInterval> | null = null
  private salto: { valor: number; veces: number } | null = null

  constructor(readonly nombre: string) {}

  protected abstract enviarInicio(): Promise<void>
  protected abstract enviarPausa(): Promise<void>
  /** Debe adelantarse a cualquier comando en cola. */
  protected abstract enviarParada(): Promise<void>
  protected abstract enviarObjetivo(o: Objetivo): Promise<void>
  protected abstract cerrar(): void

  alLeer(o: (l: Lectura) => void) {
    this.lectores.add(o)
    return () => void this.lectores.delete(o)
  }
  alCortarse(o: () => void) {
    this.cortes.add(o)
    return () => void this.cortes.delete(o)
  }
  alDiagnosticar(o: (s: string) => void) {
    this.diagnosticos.add(o)
    return () => void this.diagnosticos.delete(o)
  }

  async iniciar() {
    this.exigirControl()
    this.soltarParada()
    if (this.ultima.estado === 'corriendo') return
    await this.enviarInicio()
  }

  async pausar() {
    this.exigirControl()
    this.olvidarObjetivo()
    await this.enviarPausa()
  }

  async parar() {
    /* Sin exigirControl: ante la duda, siempre se intenta parar. */
    this.olvidarObjetivo()
    this.soltarParada()
    if (!this.viva) return
    this.parando = true
    let intentos = 1
    this.relojParar = setInterval(() => {
      if (!this.parando || intentos >= INSISTENCIAS_PARAR) {
        if (this.parando) this.anotar('La cinta no confirmó la parada')
        return this.soltarParada()
      }
      intentos += 1
      this.enviarParada().catch((e) => this.anotar(`Parar falló: ${String(e)}`))
    }, CADA_PARAR_MS)
    await this.enviarParada()
  }

  async fijar(o: Objetivo) {
    this.exigirControl()
    if (this.parando) return
    const l = this.limites
    const limpio: Objetivo = {}
    if (o.velocidad !== undefined) {
      if (!Number.isFinite(o.velocidad)) throw new Error('Velocidad no válida')
      limpio.velocidad = redondearA(o.velocidad, l.velPaso, l.velMin, l.velMax)
    }
    if (o.inclinacion !== undefined && l.admiteInclinacion) {
      if (!Number.isFinite(o.inclinacion)) throw new Error('Inclinación no válida')
      limpio.inclinacion = redondearA(o.inclinacion, l.inclPaso, l.inclMin, l.inclMax)
    }
    if (limpio.velocidad === undefined && limpio.inclinacion === undefined) return
    if (this.ultima.estado !== 'corriendo') {
      /* En la cuenta 3-2-1 la cinta ignora los cambios: se aplica al empezar a andar. */
      this.pendiente = { ...this.pendiente, ...limpio }
      return
    }
    await this.aplicar(limpio)
  }

  desconectar() {
    if (!this.viva) return
    this.apagar()
    this.cerrar()
  }

  protected exigirControl() {
    if (!this.viva) throw new Error('La caminadora no está conectada')
    if (!this.controlable) throw new Error('Esta caminadora no acepta órdenes de la app')
  }

  protected anotar(linea: string) {
    anotarCinta(`nota: ${linea}`)
    this.diagnosticos.forEach((o) => o(linea))
  }

  protected cortada() {
    if (!this.viva) return
    this.apagar()
    this.cortes.forEach((o) => o())
  }

  protected publicar(cruda: Lectura) {
    if (!this.viva) return
    const l = { ...cruda, velocidad: this.sinFantasmas(cruda.velocidad) }
    this.ultima = l
    const quieta = l.velocidad === 0 && l.estado !== 'corriendo' && l.estado !== 'cuenta'
    if (this.parando && quieta) this.soltarParada()
    if (l.estado === 'llave' || l.estado === 'error' || l.estado === 'pausada') this.olvidarObjetivo()
    this.lectores.forEach((o) => o(l))
    if (l.estado === 'corriendo' && this.pendiente && !this.parando) {
      const p = this.pendiente
      this.pendiente = null
      this.aplicar(p, true).catch((e) => this.anotar(`Objetivo falló: ${String(e)}`))
    }
  }

  /** Algunos módulos sueltan tramas sueltas con el doble de velocidad: un salto así exige 3 lecturas iguales.
      Las bajadas pasan siempre al instante. */
  private sinFantasmas(v: number): number {
    const previa = this.ultima.velocidad
    const sospechosa = previa >= 1 && v >= previa * 1.8 && v <= previa * 2.2
    if (!sospechosa) {
      this.salto = null
      return v
    }
    const veces = this.salto && Math.abs(this.salto.valor - v) < 0.2 ? this.salto.veces + 1 : 1
    this.salto = { valor: v, veces }
    if (veces < 3) return previa
    this.salto = null
    return v
  }

  /** `recienArrancada`: la banda pasa sola de 0 a su mínimo (0,8 en la Centurfit) y en ese rato puede tirar la orden.
      Ese movimiento no es obedecer: si se queda quieta en el mínimo, se repite. */
  private async aplicar(o: Objetivo, recienArrancada = false) {
    this.soltarObjetivo()
    const antes = { v: this.ultima.velocidad, i: this.ultima.inclinacion }
    let intentos = 0
    let anterior = antes.v
    this.relojObjetivo = setInterval(() => {
      const u = this.ultima
      const estable = u.velocidad === anterior
      anterior = u.velocidad
      const enMinimo = u.velocidad > 0 && u.velocidad <= this.limites.velMin + MARGEN_ARRANQUE
      if (recienArrancada && enMinimo && u.velocidad !== antes.v && o.velocidad !== u.velocidad) {
        antes.v = u.velocidad
        if (!estable) return
      }
      /* Solo se repite si la cinta NO reaccionó en nada. Si se movió, o alguien tocó la consola, manda la cinta. */
      const sorda =
        u.estado === 'corriendo' &&
        ((o.velocidad !== undefined && o.velocidad !== antes.v && u.velocidad === antes.v) ||
          (o.inclinacion !== undefined && o.inclinacion !== antes.i && u.inclinacion === antes.i))
      if (!sorda || intentos >= REINTENTOS_OBJETIVO) {
        if (sorda) this.anotar('La cinta ignoró el cambio de velocidad o inclinación')
        return this.soltarObjetivo()
      }
      intentos += 1
      this.enviarObjetivo(o).catch((e) => this.anotar(`Reintento falló: ${String(e)}`))
    }, CADA_OBJETIVO_MS)
    await this.enviarObjetivo(o)
  }

  private olvidarObjetivo() {
    this.pendiente = null
    this.soltarObjetivo()
  }

  private soltarObjetivo() {
    if (this.relojObjetivo) clearInterval(this.relojObjetivo)
    this.relojObjetivo = null
  }

  private soltarParada() {
    this.parando = false
    if (this.relojParar) clearInterval(this.relojParar)
    this.relojParar = null
  }

  protected apagar() {
    this.viva = false
    this.olvidarObjetivo()
    this.soltarParada()
  }
}
