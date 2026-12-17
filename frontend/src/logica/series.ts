/* Series de cinta con niveles 1 a 10, como los programas de FitShow pero con fundamento:
   - Cada tramo tiene un valor en el nivel 1 y otro en el 10; los niveles de en medio se interpolan.
   - Después se aplican topes de seguridad: velocidad al caminar, inclinación por nivel, nada de inclinación
     alta con velocidad alta, cambios bruscos suavizados con rampa, tramos de 30 s o más (el motor tarda en
     llegar) y un esfuerzo máximo (MET, ecuaciones ACSM) por nivel.
   - El nivel lo sugiere la app según cómo le fue a la persona, pero siempre lo confirma ella.
   Bases: ecuaciones metabólicas ACSM; caminata japonesa por intervalos (Nemoto 2007); Tabata 1996 adaptado a
   40-45 s de trabajo porque la cinta no llega a velocidad en 20 s; guías ACSM/OMS de 150-300 min por semana. */
import type { TipoArte } from '@componentes/Arte'
import { Entreno, Intencion, PasoFijo, PasoRampa, vaCorriendo, vo2 } from '@sesion'

export type IdSerie = 'paseo' | 'quema' | 'cuestas' | 'intervalos' | 'escalera' | 'tabata' | 'trote' | 'montana'

/** Un número fijo o lo que vale en el nivel 1 y en el 10. */
type Valor = number | readonly [number, number]

type Rol = 'calentar' | 'caminar' | 'subir' | 'empujar' | 'recuperar' | 'trotar' | 'enfriar'

interface TramoSerie {
  rol: Rol
  /** Segundos. */
  dur: Valor
  vel: Valor
  incl: Valor
  aviso?: string
}
interface RepiteSerie {
  veces: Valor | ((nivel: number) => number)
  tramos: Pieza[]
  /** Pausa entre vueltas, salvo después de la última. */
  entre?: TramoSerie
}
type Pieza = TramoSerie | RepiteSerie

export interface Serie {
  id: IdSerie
  nombre: string
  idea: string
  arte: TipoArte
  /** Tramos para trotar: solo si la persona trota. */
  trota: boolean
  piezas: Pieza[]
  fundamento: string
}

const MIN = 60
const cal = (d = 4 * MIN, vel: Valor = [3.5, 4.2]): TramoSerie => ({ rol: 'calentar', dur: d, vel, incl: 0 })
const enf = (d = 4 * MIN): TramoSerie => ({ rol: 'enfriar', dur: d, vel: [3.5, 3.8], incl: 0 })

export const SERIES: Serie[] = [
  {
    id: 'paseo',
    nombre: 'Paseo base',
    idea: 'Caminata continua que se alarga y acelera nivel a nivel. La puerta de entrada.',
    arte: 'caminar',
    trota: false,
    piezas: [
      cal(3 * MIN, 3.5),
      { rol: 'caminar', dur: [14 * MIN, 32 * MIN], vel: [4.0, 5.8], incl: [1, 4], aviso: 'Paso firme, puedes hablar' },
      enf(3 * MIN),
    ],
    fundamento: 'Caminata continua de intensidad moderada (ACSM). Sube primero el tiempo, luego el ritmo.',
  },
  {
    id: 'quema',
    nombre: 'Quema grasa',
    idea: 'Ritmo constante con olas suaves de inclinación. Esfuerzo 4 a 5 de 10: puedes conversar.',
    arte: 'cardio',
    trota: false,
    piezas: [
      cal(4 * MIN),
      {
        veces: 6,
        tramos: [
          { rol: 'subir', dur: 3 * MIN, vel: [4.2, 5.6], incl: [2, 6], aviso: 'Ola arriba' },
          { rol: 'caminar', dur: MIN, vel: [4.0, 5.2], incl: [0, 1] },
        ],
      },
      enf(2 * MIN),
    ],
    fundamento: 'Zona 2 estable (MICT): igual de eficaz que los intervalos para bajar de peso y más fácil de sostener.',
  },
  {
    id: 'cuestas',
    nombre: 'Cuestas',
    idea: 'Pirámide de inclinación: sube poco a poco, corona y baja. Mucho esfuerzo sin impacto.',
    arte: 'cuesta',
    trota: false,
    piezas: [
      cal(4 * MIN, [3.8, 4.2]),
      ...(
        [
          [1, 3],
          [2, 6],
          [3, 9],
          [4, 12],
          [3, 9],
          [2, 6],
          [1, 3],
        ] as const
      ).map((incl, n): TramoSerie => ({
        rol: 'subir',
        dur: 2 * MIN,
        vel: [4.0, 5.1],
        incl,
        aviso: n === 3 ? 'La cima: sostén el paso' : undefined,
      })),
      { rol: 'recuperar', dur: 2 * MIN, vel: [4.0, 4.6], incl: 0 },
      { rol: 'subir', dur: 4 * MIN, vel: [4.0, 5.1], incl: [4, 12], aviso: 'Última subida larga' },
      enf(),
    ],
    fundamento:
      'Caminar en cuesta da el gasto de un trote suave con mucho menos impacto en rodillas (estudios con adultos con obesidad).',
  },
  {
    id: 'intervalos',
    nombre: 'Intervalos japoneses',
    idea: '3 minutos rápido y 3 lento. Del nivel 4 hay 5 vueltas y del 7, 6.',
    arte: 'tabata',
    trota: false,
    piezas: [
      cal(5 * MIN, 3.8),
      {
        veces: (n) => (n <= 3 ? 4 : n <= 6 ? 5 : 6),
        tramos: [
          { rol: 'empujar', dur: 3 * MIN, vel: [4.8, 6.3], incl: [0, 4], aviso: 'Rápido: braceo fuerte' },
          { rol: 'recuperar', dur: 3 * MIN, vel: [3.5, 4.0], incl: 0, aviso: 'Lento: recupera el aire' },
        ],
      },
      enf(5 * MIN),
    ],
    fundamento:
      'Caminata por intervalos (Nemoto y otros, 2007): mejora la forma física y la presión más que caminar parejo.',
  },
  {
    id: 'escalera',
    nombre: 'Escalera',
    idea: 'Cada minuto un poco más rápido hasta la cima y de vuelta. Dos veces.',
    arte: 'caminar',
    trota: false,
    piezas: [
      cal(),
      {
        veces: 2,
        tramos: [0, 1, 2, 3, 4, 3, 2, 1, 0].map((k): TramoSerie => ({
          rol: k >= 3 ? 'empujar' : 'caminar',
          dur: MIN,
          vel: [4.0 + 0.3 * k, 5.0 + 0.4 * k],
          incl: [0, 3],
          aviso: k === 4 ? 'Escalón más alto' : undefined,
        })),
      },
      enf(),
    ],
    fundamento: 'Pirámide de ritmo: trabaja cerca del umbral poco tiempo y se recupera bajando.',
  },
  {
    id: 'tabata',
    nombre: 'Tabata en la cinta',
    idea: 'Ráfagas cortas en cuesta con recuperación larga. Tabata adaptado y seguro para caminar.',
    arte: 'tabata',
    trota: false,
    piezas: [
      cal(6 * MIN, 3.8),
      {
        veces: (n) => (n <= 4 ? 2 : 3),
        tramos: [
          {
            veces: 6,
            tramos: [
              { rol: 'empujar', dur: [45, 40], vel: [5.2, 6.3], incl: [3, 8], aviso: 'Ráfaga' },
              { rol: 'recuperar', dur: [75, 50], vel: 3.8, incl: 0 },
            ],
          },
        ],
        entre: { rol: 'recuperar', dur: 2 * MIN, vel: 3.5, incl: 0, aviso: 'Pausa entre ciclos' },
      },
      enf(5 * MIN),
    ],
    fundamento:
      'Tabata (1996) usa 20 s a esfuerzo máximo; para principiantes y en cinta se alarga el trabajo a 40-45 s porque el motor tarda en llegar.',
  },
  {
    id: 'trote',
    nombre: 'Primer trote',
    idea: 'De caminar a trotar: 4 vueltas con un trote que pasa de 1 a 6 minutos.',
    arte: 'correr',
    trota: true,
    piezas: [
      cal(5 * MIN, 4.0),
      {
        veces: 4,
        tramos: [
          { rol: 'trotar', dur: [MIN, 6 * MIN], vel: [6.5, 8.0], incl: 0, aviso: 'Trote suave' },
          { rol: 'recuperar', dur: [2 * MIN, MIN], vel: 4.5, incl: 0, aviso: 'Camina' },
        ],
      },
      enf(5 * MIN),
    ],
    fundamento: 'Progresión de caminar-trotar al estilo "de cero a 5 km": sube el trote, baja la caminata.',
  },
  {
    id: 'montana',
    nombre: 'Montaña',
    idea: 'Lomas largas de fin de semana: subir, coronar y bajar tres veces.',
    arte: 'cuesta',
    trota: false,
    piezas: [
      cal(5 * MIN),
      {
        veces: 3,
        tramos: [
          { rol: 'subir', dur: 5 * MIN, vel: [4.0, 5.0], incl: [3, 7] },
          { rol: 'subir', dur: 3 * MIN, vel: [4.0, 5.0], incl: [5, 10], aviso: 'Lo más empinado' },
          { rol: 'caminar', dur: 2 * MIN, vel: [4.0, 5.0], incl: [1, 3] },
        ],
      },
      enf(5 * MIN),
    ],
    fundamento: 'Trabajo largo en cuesta: mucho gasto con poco impacto. Ideal para sumar minutos.',
  },
]

export const NIVELES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const

export const serieDe = (id: string): Serie | undefined => SERIES.find((s) => s.id === id)

const en = (v: Valor, nivel: number): number => {
  if (typeof v === 'number') return v
  const t = (nivel - 1) / 9
  return v[0] + (v[1] - v[0]) * t
}
const uno = (x: number) => Math.round(x * 10) / 10
const medio = (x: number) => Math.round(x * 2) / 2

/** Esfuerzo máximo permitido por nivel, en MET: 5 en el 1, 7 en el 5 y 9,5 en el 10. */
export const metMaximo = (nivel: number): number => (nivel <= 5 ? 5 + (nivel - 1) * 0.5 : 7 + (nivel - 5) * 0.5)
export const metDe = (vel: number, incl: number, trota: boolean): number =>
  vo2(vel, incl, vaCorriendo(vel, trota)) / 3.5

/** Topes de velocidad al caminar y de inclinación. */
export const VEL_MAX_CAMINANDO = 6.5
export const inclMaxima = (nivel: number): number => (nivel <= 8 ? 10 : 12)
/** Inclinación alta solo caminando despacio. */
const INCL_ALTA = 8
const VEL_CON_INCL_ALTA = 5.5
/** El salto más grande entre tramos sin rampa. */
const SALTO_VEL = 2
const SALTO_INCL = 4
const RAMPA_S = 20
const TRAMO_MIN_S = 30

interface Plano {
  rol: Rol
  dur: number
  vel: number
  incl: number
  aviso?: string
}

const aplanarPiezas = (piezas: Pieza[], nivel: number): Plano[] =>
  piezas.flatMap((p): Plano[] => {
    if ('veces' in p) {
      const veces = Math.max(1, Math.round(typeof p.veces === 'function' ? p.veces(nivel) : en(p.veces, nivel)))
      const vuelta = aplanarPiezas(p.tramos, nivel)
      const entre = p.entre ? aplanarPiezas([p.entre], nivel) : []
      return Array.from({ length: veces }, (_, n) => [...vuelta, ...(n < veces - 1 ? entre : [])]).flat()
    }
    return [{ rol: p.rol, dur: en(p.dur, nivel), vel: en(p.vel, nivel), incl: en(p.incl, nivel), aviso: p.aviso }]
  })

/** Aplica los topes de seguridad a un tramo. Devuelve velocidad e inclinación finales. */
export const conTopes = (
  rol: Rol,
  vel: number,
  incl: number,
  nivel: number,
  topes: { velMax: number; inclMax: number },
): { vel: number; incl: number } => {
  const trota = rol === 'trotar'
  let v = Math.min(vel, topes.velMax, trota ? Infinity : VEL_MAX_CAMINANDO)
  let i = Math.min(incl, topes.inclMax, inclMaxima(nivel))
  if (i > INCL_ALTA && v > VEL_CON_INCL_ALTA) i = INCL_ALTA
  /* Si el esfuerzo pasa el tope del nivel, baja primero la velocidad y después la inclinación. */
  const tope = metMaximo(nivel)
  while (metDe(v, i, trota) > tope && v > 3) v = uno(v - 0.1)
  while (metDe(v, i, trota) > tope && i > 0) i = medio(i - 0.5)
  return { vel: uno(Math.max(0.5, v)), incl: medio(Math.max(0, i)) }
}

const INTENCION: Record<Rol, Intencion> = {
  calentar: 'calentar',
  caminar: 'caminar',
  subir: 'caminar',
  empujar: 'caminar',
  recuperar: 'recuperar',
  trotar: 'correr',
  enfriar: 'enfriar',
}

/** La sesión de una serie en un nivel, lista para la cinta. */
export const entrenoDeSerie = (
  serie: Serie,
  nivel: number,
  topes: { velMax: number; inclMax: number } = { velMax: 20, inclMax: 15 },
): Entreno => {
  const n = Math.min(10, Math.max(1, Math.round(nivel)))
  const planos = aplanarPiezas(serie.piezas, n).map((p) => ({ ...p, ...conTopes(p.rol, p.vel, p.incl, n, topes) }))
  const pasos: (PasoFijo | PasoRampa)[] = []
  let antes: { vel: number; incl: number } | null = null
  for (const p of planos) {
    let dur = Math.max(TRAMO_MIN_S, Math.round(p.dur))
    const brusco = antes && (Math.abs(p.vel - antes.vel) > SALTO_VEL || Math.abs(p.incl - antes.incl) > SALTO_INCL)
    if (antes && brusco) {
      pasos.push({
        type: 'ramp',
        duration: RAMPA_S,
        from: { speed: antes.vel, incline: antes.incl },
        to: { speed: p.vel, incline: p.incl },
        intent: INTENCION[p.rol],
      })
      /* La rampa sale del tramo si le alcanza; si no, se suma: un tramo corto igual llega a su ritmo. */
      if (dur - RAMPA_S >= TRAMO_MIN_S) dur -= RAMPA_S
    }
    pasos.push({ type: 'steady', duration: dur, speed: p.vel, incline: p.incl, intent: INTENCION[p.rol], cue: p.aviso })
    antes = p
  }
  return {
    schema: 'treadmill-workout/1',
    id: `serie-${serie.id}-n${n}`,
    name: `${serie.nombre} · nivel ${n}`,
    steps: pasos,
    source: { name: 'MyWorkoutAS', license: 'MIT' },
  }
}

export interface Ficha {
  minutos: number
  kcal: number
  velMax: number
  inclMax: number
  metPico: number
}

/** Lo que cuesta un nivel: minutos, kcal ACTIVAS estimadas (ACSM, (VO2 − 3,5) × kg / 200 por minuto), máximos y pico. */
export const fichaDe = (entreno: Entreno, pesoKg: number, trota: boolean): Ficha => {
  let s = 0
  let kcal = 0
  let velMax = 0
  let inclMax = 0
  let metPico = 0
  for (const p of entreno.steps) {
    if (p.type === 'repeat') continue
    const v = p.type === 'steady' ? p.speed : (p.from.speed + p.to.speed) / 2
    const i = p.type === 'steady' ? (p.incline ?? 0) : ((p.from.incline ?? 0) + (p.to.incline ?? 0)) / 2
    s += p.duration
    kcal += (((vo2(v, i, vaCorriendo(v, trota)) - 3.5) * pesoKg) / 200) * (p.duration / 60)
    velMax = Math.max(velMax, v)
    inclMax = Math.max(inclMax, i)
    metPico = Math.max(metPico, metDe(v, i, trota))
  }
  return { minutos: Math.round(s / 60), kcal: Math.round(kcal), velMax: uno(velMax), inclMax, metPico: uno(metPico) }
}

/* ---------- Nivel sugerido ---------- */

export type Sensacion = 'facil' | 'bien' | 'cansancio' | 'dolor'

export interface Vez {
  /** ISO. */
  fecha: string
  nivel: number
  completada: boolean
  sensacion?: Sensacion
}

export interface Sugerencia {
  nivel: number
  cambio: 'subir' | 'mantener' | 'bajar'
  porque: string
}

const DIA = 86_400_000

/** Reglas: dos veces cómodas y completas → subir (máx. una vez por semana); dolor, dos incompletas o mucho
    cansancio seguido → bajar; más de 14 días sin hacerla → bajar uno al volver. Nunca más allá de 1 a 10. */
export const sugerirNivel = (veces: Vez[], hoy = new Date()): Sugerencia => {
  const orden = [...veces].sort((a, b) => b.fecha.localeCompare(a.fecha))
  const ultima = orden[0]
  if (!ultima) return { nivel: 1, cambio: 'mantener', porque: 'Empieza en el nivel 1 y la app te guía.' }
  const nivel = ultima.nivel
  const limitar = (x: number) => Math.min(10, Math.max(1, x))
  const dias = (hoy.getTime() - new Date(ultima.fecha).getTime()) / DIA
  if (dias > 14)
    return {
      nivel: limitar(nivel - 1),
      cambio: nivel > 1 ? 'bajar' : 'mantener',
      porque: 'Pasaron más de 2 semanas: retoma un nivel abajo.',
    }
  if (ultima.sensacion === 'dolor')
    return {
      nivel: limitar(nivel - 1),
      cambio: nivel > 1 ? 'bajar' : 'mantener',
      porque: 'Te dolió algo: baja un nivel y consulta si sigue.',
    }
  const dos = orden.filter((v) => v.nivel === nivel).slice(0, 2)
  if (dos.length === 2) {
    if (dos.every((v) => !v.completada) || dos.every((v) => v.sensacion === 'cansancio'))
      return {
        nivel: limitar(nivel - 1),
        cambio: nivel > 1 ? 'bajar' : 'mantener',
        porque: 'Las dos últimas costaron mucho: baja un nivel.',
      }
    const comodas = dos.every((v) => v.completada && v.sensacion === 'facil')
    const subioHace = orden.find((v) => v.nivel < nivel)
    const primeraEnEste = [...orden].reverse().find((v) => v.nivel === nivel)
    const semana = !subioHace || !primeraEnEste || hoy.getTime() - new Date(primeraEnEste.fecha).getTime() >= 7 * DIA
    if (comodas && nivel < 10 && semana)
      return { nivel: nivel + 1, cambio: 'subir', porque: 'Dos veces completas y fáciles: ¡sube al siguiente nivel!' }
  }
  if (!ultima.completada || ultima.sensacion === 'cansancio')
    return { nivel, cambio: 'mantener', porque: 'Repite este nivel hasta que salga completo y cómodo.' }
  if (ultima.sensacion === 'facil' && nivel < 10)
    return { nivel, cambio: 'mantener', porque: 'Te fue fácil: una vez más así de cómoda y subes de nivel.' }
  return { nivel, cambio: 'mantener', porque: 'Vas en tu zona: repite este nivel una vez más.' }
}

/** Una sesión cuenta como completa si hizo al menos el 90 % del tiempo del nivel. */
export const completada = (segundos: number, planeados: number): boolean => segundos >= planeados * 0.9

/** Lee "serie-cuestas-n4" → { id: 'cuestas', nivel: 4 }. */
export const refDeSerie = (ref?: string | null): { id: IdSerie; nivel: number } | null => {
  const m = /^serie-([a-z]+)-n(\d{1,2})$/.exec(ref ?? '')
  return m && serieDe(m[1]) ? { id: m[1] as IdSerie, nivel: Number(m[2]) } : null
}
