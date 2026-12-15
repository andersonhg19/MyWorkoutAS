/* Traduce un tramo a lo que la cinta puede dar, buscando el mismo costo de oxígeno. */
import { vo2 } from '@sesion/acsm'

import type { LimitesDeUso, Zona } from './tipos'

export interface Pedido {
  kmh: number
  incl: number
  corre: boolean
  zona: Zona
  /** Tramos de un minuto o pruebas: la inclinación no se sube para compensar. */
  inclFija?: boolean
  velPiso?: number
  velTope?: number
}

export interface Adaptado {
  kmh: number
  incl: number
  /** Costo conseguido frente al pedido, antes de redondear. */
  alcance: number
  /** Por cuánto multiplicar la duración para acercar la carga. */
  alargar: number
  limitado: boolean
}

/** Más de 4 puntos de cuesta extra cargan demasiado la pantorrilla. */
const CUESTA_EXTRA_MAX = 4
/** La regla general permite 25 %; aquí se queda en 10 % para no pasar el tope de sesión larga. */
const ALARGAR_MAX = 1.1
const ACORTAR_MAX = 0.9

const limitar = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x))
const haciaAbajo = (x: number, paso: number) => Number((Math.floor(x / paso + 1e-6) * paso).toFixed(2))

/* `vo2` elige la ecuación por velocidad. Como es lineal, se mide en el dominio de cada una y se escala:
   así un trote a 7 km/h cuesta como correr y no como caminar. */
const REFERENCIA = { correr: 12, caminar: 5 }
export const costoPorKmh = (corre: boolean, incl: number): number => {
  const v = corre ? REFERENCIA.correr : REFERENCIA.caminar
  return (vo2(v, incl) - 3.5) / v
}

const inclinacionPara = (costo: number, kmh: number, corre: boolean): number => {
  const plano = costoPorKmh(corre, 0)
  return (costo / kmh - plano) / (costoPorKmh(corre, 1) - plano)
}

/** Deja los límites en pasos que la cinta acepta: 0,1 km/h y 1 %. */
export const normalizarLimites = (l: LimitesDeUso): LimitesDeUso => {
  if (![l.velMin, l.velMax, l.inclMax].every(Number.isFinite) || l.velMax <= 0) {
    throw new RangeError('Los límites de la cinta no son válidos')
  }
  const velMax = haciaAbajo(l.velMax, 0.1)
  const velMin = Number((Math.ceil(Math.max(0.1, l.velMin) * 10 - 1e-6) / 10).toFixed(1))
  return { velMin: Math.min(velMin, velMax), velMax, inclMax: Math.max(0, haciaAbajo(l.inclMax, 1)) }
}

const duracionPara = (alcance: number, zona: Zona): number => {
  if (zona === 1) return 1
  if (alcance > 1.05) return Math.max(ACORTAR_MAX, 1 / alcance)
  if (zona === 2 && alcance >= 0.75 && alcance < 0.95) return Math.min(ALARGAR_MAX, 1 / alcance)
  return 1
}

/** `lim` ya normalizado. La zona 1 nunca compensa: recuperar más suave está bien. */
export const adaptar = (p: Pedido, lim: LimitesDeUso): Adaptado => {
  const velMax = limitar(p.velTope ?? lim.velMax, lim.velMin, lim.velMax)
  const velMin = limitar(p.velPiso ?? lim.velMin, lim.velMin, velMax)
  const compensa = p.zona > 1
  const costo = p.kmh * costoPorKmh(p.corre, p.incl)
  const incl1 = Math.min(p.incl, lim.inclMax)
  const kmh = limitar(compensa ? costo / costoPorKmh(p.corre, incl1) : p.kmh, velMin, velMax)
  const inclTope = compensa && !p.inclFija ? Math.min(lim.inclMax, p.incl + CUESTA_EXTRA_MAX) : incl1
  const incl = limitar(inclinacionPara(costo, kmh, p.corre), 0, inclTope)
  const alcance = (kmh * costoPorKmh(p.corre, incl)) / costo
  const alargar = duracionPara(alcance, p.zona)
  return {
    kmh: Math.max(lim.velMin, haciaAbajo(kmh, 0.1)),
    incl: haciaAbajo(incl, 1),
    alcance,
    alargar,
    limitado: compensa && alcance * alargar < 0.95,
  }
}
