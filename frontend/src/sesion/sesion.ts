/* Una sesión de entreno: escucha la cinta, sigue el plan y acumula lo REAL (lo que la cinta reporta, no lo pedido).
   Tiempo, distancia y kcal son los contadores de la máquina; lo calculado aquí solo suple lo que ella no informe.
   No depende del servidor: si se cae la red, el entreno sigue. */
import { Cinta, Lectura, Objetivo } from '@cinta'

import { cadenciaDe, esActivo, kcalActivasPorMinuto, vaCorriendo, vo2 } from './acsm'
import { LibroDeCinta, Visto, deLaCinta } from './contadores'
import { Tramo, duracionDe } from './plan'

export type Fase = 'lista' | 'cuenta' | 'andando' | 'pausada' | 'terminada' | 'desconectada'

export interface Muestra {
  s: number
  v: number
  i: number
  p: number | null
}

export interface EstadoSesion {
  fase: Fase
  lectura: Lectura
  segundos: number
  distanciaM: number
  desnivelM: number
  kcal: number
  /** De la máquina si los cuenta; si no, estimados por cadencia. */
  pasos: number
  /** Segundos a 3 MET o más: los que cierran la meta de minutos activos. */
  segundosActivos: number
  pulso: number | null
  tramo: number | null
  restanTramo: number | null
  restanPlan: number | null
  /** La persona cambió algo a mano: el tramo actual respeta su ajuste. */
  aMano: boolean
  planTerminado: boolean
  /** STOP pedido y la banda sigue moviéndose. */
  deteniendo: boolean
  sinConfirmarParada: boolean
}

export type Anuncio =
  { tipo: 'cambio'; tramo: Tramo } | { tipo: 'cuenta'; faltan: number; siguiente: Tramo } | { tipo: 'plan-terminado' }

interface Opciones {
  cinta: Cinta
  pesoKg: number
  alturaCm?: number
  tramos?: Tramo[]
  velocidadInicial?: number
  /** Hasta dónde contó el entreno anterior en la máquina. */
  visto?: Visto | null
  ahora?: () => number
}

const HUECO_MAX_S = 3
/** Tras un rato sin vernos, el plan puede bajar la velocidad solo, pero no subirla. */
const HUECO_LARGO_S = 10
/** Diferencia con el reloj de la máquina que ya se corrige. */
const DESFASE_S = 2
/** Sin estatura en el perfil los pasos se estiman con una media: mejor aproximado que nada. */
const ALTURA_MEDIA_CM = 165
const MUESTRA_CADA_S = 5
const CONFIRMAR_PARADA_MS = 4000
/** Desde que se pide arrancar, la banda puede moverse en cualquier momento: hasta aquí se espera con el STOP puesto. */
const ESPERA_ARRANQUE_MS = 15000
const pulsoCreible = (v: number) => v >= 30 && v <= 230

export class Sesion {
  readonly muestras: Muestra[] = []
  inicio: Date
  estado: EstadoSesion
  private cinta: Cinta
  private tramos: Tramo[]
  private ahora: () => number
  private ultimaT: number | null = null
  private ultimaV = 0
  private libro: LibroDeCinta
  private bruto = 0
  private propio = { distanciaM: 0, kcal: 0, pasos: 0 }
  private oyentes = new Set<(e: EstadoSesion) => void>()
  private anuncios = new Set<(a: Anuncio) => void>()
  private soltar: (() => void)[] = []
  private ultimaCuenta = -1
  private pulsoExterno: { valor: number; t: number } | null = null
  private relojParada: ReturnType<typeof setTimeout> | null = null
  private arrancada = false
  private pedidaEn = 0
  /** Cambia con cada orden: lo que quedaba por enviar de una orden anterior se descarta. */
  private orden = 0

  constructor(private op: Opciones) {
    this.cinta = op.cinta
    this.tramos = op.tramos ?? []
    this.ahora = op.ahora ?? Date.now
    this.inicio = new Date(this.ahora())
    this.libro = new LibroDeCinta(op.visto)
    this.estado = {
      fase: 'lista',
      lectura: op.cinta.ultima,
      segundos: 0,
      distanciaM: 0,
      desnivelM: 0,
      kcal: 0,
      pasos: 0,
      segundosActivos: 0,
      pulso: null,
      tramo: this.tramos.length ? 0 : null,
      restanTramo: this.tramos.length ? this.finDeBloque(0) : null,
      restanPlan: this.tramos.length ? duracionDe(this.tramos) : null,
      aMano: false,
      planTerminado: false,
      deteniendo: false,
      sinConfirmarParada: false,
    }
    this.escuchar()
  }

  alCambiar(o: (e: EstadoSesion) => void) {
    this.oyentes.add(o)
    return () => void this.oyentes.delete(o)
  }
  alAnunciar(o: (a: Anuncio) => void) {
    this.anuncios.add(o)
    return () => void this.anuncios.delete(o)
  }

  async empezar() {
    const t = this.tramos[0]
    if (!(await this.arrancar('lista'))) return
    const v = t?.velocidad ?? this.op.velocidadInicial
    if (v !== undefined) await this.cinta.fijar({ velocidad: v, inclinacion: t?.inclinacion })
  }

  /** @return si la orden sigue vigente: un STOP mientras se enviaba la anula. */
  private async arrancar(siFalla: Fase): Promise<boolean> {
    const mia = ++this.orden
    this.arrancada = true
    this.pedidaEn = this.ahora()
    this.poner({ fase: 'cuenta' })
    try {
      await this.cinta.iniciar()
    } catch (e) {
      if (mia === this.orden && this.estado.fase === 'cuenta') this.poner({ fase: siFalla })
      throw e
    }
    return mia === this.orden
  }

  async pausar() {
    this.orden += 1
    await this.cinta.pausar()
  }

  /** Reanudar es una confirmación explícita: solo aquí se vuelve a pedir la velocidad del tramo. */
  async reanudar() {
    if (!(await this.arrancar('pausada'))) return
    const t = this.tramoActual()
    if (t && !this.estado.planTerminado) {
      this.poner({ aMano: false })
      await this.cinta.fijar({ velocidad: t.velocidad, inclinacion: t.inclinacion })
    }
  }

  parar(): Promise<void> {
    /* La orden sale antes que cualquier cambio de pantalla. */
    this.orden += 1
    const envio = this.cinta.parar()
    this.poner({ deteniendo: true, sinConfirmarParada: false })
    if (this.relojParada) clearTimeout(this.relojParada)
    this.relojParada = setTimeout(() => {
      if (this.estado.deteniendo) this.poner({ sinConfirmarParada: true })
    }, CONFIRMAR_PARADA_MS)
    return envio
  }

  async ajustar(o: Objetivo) {
    if (this.tramos.length && !this.estado.planTerminado) this.poner({ aMano: true })
    await this.cinta.fijar(o)
  }

  async volverAlPlan() {
    const t = this.tramoActual()
    if (!t) return
    this.poner({ aMano: false })
    await this.cinta.fijar({ velocidad: t.velocidad, inclinacion: t.inclinacion })
  }

  recibirPulso(valor: number) {
    if (pulsoCreible(valor)) this.pulsoExterno = { valor, t: this.ahora() }
  }

  /** Tras reconectar, la persona decide: la sesión queda en pausa o adopta lo que la cinta esté haciendo. */
  cambiarCinta(nueva: Cinta) {
    this.soltarTodo()
    this.cinta = nueva
    this.poner({ fase: 'pausada', aMano: this.tramos.length > 0 })
    this.escuchar()
  }

  /** Nadie sale de la consola con la banda andando o por arrancar. */
  terminar() {
    this.orden += 1
    const { segundos, lectura, fase } = this.estado
    if (this.arrancada && (segundos === 0 || lectura.velocidad > 0 || fase === 'cuenta')) {
      void this.cinta.parar().catch(() => undefined)
    }
    this.soltarTodo()
    this.poner({ fase: 'terminada', deteniendo: false })
  }

  /** Para que el siguiente entreno no cuente otra vez lo mismo. */
  visto(): Visto | null {
    return this.libro.ultimo(this.ahora())
  }

  private escuchar() {
    this.soltar = [
      this.cinta.alLeer((l) => this.recibir(l)),
      this.cinta.alCortarse(() => this.poner({ fase: 'desconectada', deteniendo: false })),
    ]
  }

  private soltarTodo() {
    this.soltar.forEach((f) => f())
    this.soltar = []
    if (this.relojParada) clearTimeout(this.relojParada)
  }

  private tramoActual(): Tramo | null {
    return this.estado.tramo === null ? null : (this.tramos[this.estado.tramo] ?? null)
  }

  private recibir(l: Lectura) {
    const e = this.estado
    if (e.fase === 'terminada') return
    const t = this.ahora()
    const andando = l.estado === 'corriendo' || (l.estado === 'frenando' && l.velocidad > 0)
    const dt = this.ultimaT === null ? 0 : (t - this.ultimaT) / 1000
    const primera = this.ultimaT === null
    this.ultimaT = t
    const suma = this.libro.leer(l, t)
    const cambio: Partial<EstadoSesion> = { lectura: l, pulso: this.pulsoDe(l, t) }
    if (primera && suma.segundos) this.inicio = new Date(t - suma.segundos * 1000)
    const s = this.cuantoAnduvo(dt, andando, suma.segundos)
    if (s !== 0) Object.assign(cambio, this.sumar(s, l, andando))
    this.ultimaV = andando ? l.velocidad : 0

    if (andando) {
      cambio.fase = 'andando'
      this.guardarMuestra(cambio.segundos ?? e.segundos, l, cambio.pulso ?? null)
    } else if (l.estado === 'cuenta') cambio.fase = 'cuenta'
    else if (!this.esperandoArranque(l, t)) {
      if (e.segundos > 0) cambio.fase = 'pausada'
      else if (e.fase === 'cuenta') cambio.fase = 'lista'
    }

    if (e.deteniendo && l.velocidad === 0 && l.estado !== 'cuenta') {
      cambio.deteniendo = false
      cambio.sinConfirmarParada = false
    }
    this.poner(cambio)
    if (andando && !this.estado.deteniendo) this.seguirPlan(dt > HUECO_LARGO_S)
  }

  /**
   * Segundos que se anduvo desde la lectura anterior. Con la página dormida no llegan lecturas, pero la máquina siguió
   * contando: manda su reloj. Si no lo informa, el hueco no se inventa.
   */
  private cuantoAnduvo(dt: number, andando: boolean, maquina: number | null): number {
    const aqui = andando ? Math.min(Math.max(0, dt), HUECO_MAX_S) : 0
    const total = this.libro.total.segundos
    const llevo = this.estado.segundos + aqui
    /* Un contador quieto o mucho más lento no es un reloj. */
    if (maquina === null || total < llevo * 0.7 - 5 || Math.abs(total - llevo) < DESFASE_S) return aqui
    return total - this.estado.segundos
  }

  private sumar(s: number, l: Lectura, andando: boolean): Partial<EstadoSesion> {
    const e = this.estado
    const segundos = e.segundos + s
    if (s < 0) return { segundos }
    /* En un hueco, la media entre la última velocidad vista y la de ahora. */
    const v = s <= HUECO_MAX_S && andando ? l.velocidad : (this.ultimaV + (andando ? l.velocidad : this.ultimaV)) / 2
    const velocidad = v || l.velocidad
    const m = (velocidad / 3.6) * s
    const corre = vaCorriendo(velocidad, e.tramo !== null && this.tramos[e.tramo]?.intencion === 'correr')
    const altura = this.op.alturaCm ?? ALTURA_MEDIA_CM
    const yo = this.propio
    yo.distanciaM += m
    yo.kcal += (kcalActivasPorMinuto(velocidad, l.inclinacion, this.op.pesoKg, corre) * s) / 60
    yo.pasos += (cadenciaDe(velocidad, altura, corre) * s) / 60
    this.bruto += (vo2(velocidad, l.inclinacion, corre) * this.op.pesoKg * s) / 200 / 60
    const { distanciaM, kcal, pasos } = this.libro.total
    return {
      segundos,
      distanciaM: Math.max(e.distanciaM, deLaCinta(distanciaM, yo.distanciaM, 50, 1.6) ?? yo.distanciaM),
      kcal: Math.max(e.kcal, deLaCinta(kcal, this.bruto, 5, 3) ?? yo.kcal),
      pasos: Math.max(e.pasos, deLaCinta(pasos, yo.pasos, 50, 2) ?? yo.pasos),
      desnivelM: e.desnivelM + (m * Math.max(0, l.inclinacion)) / 100,
      segundosActivos: e.segundosActivos + (esActivo(velocidad, l.inclinacion, altura, corre) ? s : 0),
    }
  }

  private esperandoArranque(l: Lectura, t: number): boolean {
    const { fase, deteniendo } = this.estado
    const imposible = deteniendo || l.estado === 'llave' || l.estado === 'error'
    return fase === 'cuenta' && !imposible && t - this.pedidaEn < ESPERA_ARRANQUE_MS
  }

  private pulsoDe(l: Lectura, t: number): number | null {
    if (this.pulsoExterno && t - this.pulsoExterno.t < 10000) return this.pulsoExterno.valor
    return l.pulso !== null && pulsoCreible(l.pulso) ? l.pulso : null
  }

  private guardarMuestra(s: number, l: Lectura, p: number | null) {
    const ultima = this.muestras[this.muestras.length - 1]
    if (!ultima || s - ultima.s >= MUESTRA_CADA_S) {
      this.muestras.push({ s: Math.round(s), v: l.velocidad, i: l.inclinacion, p })
    }
  }

  /** Una rampa son varios pedazos seguidos, pero para la persona es un solo tramo. */
  private finDeBloque(n: number): number {
    let fin = n
    while (this.tramos[fin + 1]?.continua) fin += 1
    return this.tramos[fin].hasta
  }

  private seguirPlan(trasHueco: boolean) {
    const { tramo, segundos, planTerminado } = this.estado
    if (tramo === null || planTerminado) return
    const total = duracionDe(this.tramos)
    if (segundos >= total) {
      this.poner({ planTerminado: true, restanTramo: 0, restanPlan: 0 })
      this.anunciar({ tipo: 'plan-terminado' })
      void this.parar()
      return
    }
    let n = tramo
    while (n < this.tramos.length - 1 && segundos >= this.tramos[n].hasta) n += 1
    const actual = this.tramos[n]
    const restan = this.finDeBloque(n) - segundos
    if (n !== tramo) {
      /* Cada tramo nuevo retoma el plan, salvo los pedazos de una rampa que la persona ya corrigió a mano. */
      const sube = trasHueco && actual.velocidad > this.estado.lectura.velocidad
      const respeta = sube || (this.estado.aMano && actual.continua)
      this.poner({ tramo: n, aMano: respeta })
      if (!respeta) {
        this.cinta.fijar({ velocidad: actual.velocidad, inclinacion: actual.inclinacion }).catch(() => undefined)
      }
      if (!actual.continua) this.anunciar({ tipo: 'cambio', tramo: actual })
    }
    this.poner({ restanTramo: restan, restanPlan: total - segundos })
    const siguiente = this.tramos.find((t) => t.desde >= this.finDeBloque(n))
    const faltan = Math.ceil(restan)
    if (siguiente && faltan <= 3 && faltan > 0 && siguiente.desde - faltan !== this.ultimaCuenta) {
      this.ultimaCuenta = siguiente.desde - faltan
      this.anunciar({ tipo: 'cuenta', faltan, siguiente })
    }
  }

  private anunciar(a: Anuncio) {
    this.anuncios.forEach((o) => o(a))
  }

  private poner(c: Partial<EstadoSesion>) {
    this.estado = { ...this.estado, ...c }
    this.oyentes.forEach((o) => o(this.estado))
  }
}
