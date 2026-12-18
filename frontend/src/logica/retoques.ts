/* Cambios de la persona a una sesión de su plan, como en FitShow: duración, velocidad e inclinación de cada tramo,
 * vueltas de una repetición, duplicar, mover o quitar un tramo. Solo se guardan las diferencias: el plan se genera
 * igual que siempre y encima se aplican los cambios, así «Volver al original» es borrar la lista.
 * Además, el ajuste rápido de un día (cansancio, poco tiempo, más duro) vale solo esa fecha. */
import type { Entreno, Paso } from '@sesion'

import type { Ajuste } from '../planes'

/** Ruta de un paso: "3" = paso 3; "3.1" = paso 1 dentro de la repetición 3. */
export type Cambio =
  | { p: string; s?: number; v?: number; i?: number }
  | { p: string; x: number }
  | { p: string; del: 1 }
  | { p: string; dup: 1 }
  | { p: string; mv: -1 | 1 }

export type Rapido = 'cansado' | 'corto' | 'duro'

export interface Retoques {
  /** Clave "semana-sesión". */
  e?: Record<string, Cambio[]>
  /** Ajuste de un solo día: f = fecha AAAA-MM-DD. */
  hoy?: { f: string; k: Rapido; min?: number }
}

export const MAX_CAMBIOS = 24
export const MAX_SESIONES = 12
export const DURACION = { min: 30, max: 30 * 60, paso: 15 } as const
export const VEL = { min: 1, max: 20, paso: 0.1 } as const
export const INCL = { min: 0, max: 15, paso: 0.5 } as const

export const claveSesion = (semana: number, sesion: number) => `${semana}-${sesion}`

const redondear = (x: number, paso: number) => Math.round(x / paso) * paso
const entre = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
const limpiar = (x: number, r: { min: number; max: number; paso: number }) =>
  Number(entre(redondear(x, r.paso), r.min, r.max).toFixed(2))

const copiar = (pasos: Paso[]): Paso[] => JSON.parse(JSON.stringify(pasos)) as Paso[]

/** La lista que contiene la ruta y el índice dentro de ella; null si ya no existe. */
const ubicar = (pasos: Paso[], ruta: string): { lista: Paso[]; n: number } | null => {
  const partes = ruta.split('.').map(Number)
  if (partes.some((x) => !Number.isInteger(x) || x < 0) || partes.length > 2) return null
  if (partes.length === 1) return partes[0] < pasos.length ? { lista: pasos, n: partes[0] } : null
  const r = pasos[partes[0]]
  if (r?.type !== 'repeat' || partes[1] >= r.steps.length) return null
  return { lista: r.steps, n: partes[1] }
}

const aplicarUno = (pasos: Paso[], c: Cambio): boolean => {
  const u = ubicar(pasos, c.p)
  if (!u) return false
  const { lista, n } = u
  const paso = lista[n]
  if ('del' in c) {
    /* Nunca deja la sesión (ni una repetición) vacía. */
    if (lista.length <= 1) return false
    lista.splice(n, 1)
    return true
  }
  if ('dup' in c) {
    lista.splice(n + 1, 0, copiar([paso])[0])
    return true
  }
  if ('mv' in c) {
    const m = n + c.mv
    if (m < 0 || m >= lista.length) return false
    ;[lista[n], lista[m]] = [lista[m], lista[n]]
    return true
  }
  if ('x' in c) {
    if (paso.type !== 'repeat') return false
    paso.times = entre(Math.round(c.x), 1, 30)
    return true
  }
  if (paso.type === 'repeat') return false
  if (c.s !== undefined) paso.duration = limpiar(c.s, DURACION)
  if (paso.type === 'steady') {
    if (c.v !== undefined) paso.speed = limpiar(c.v, VEL)
    if (c.i !== undefined) paso.incline = limpiar(c.i, INCL)
  } else {
    /* En una rampa se cambia hasta dónde llega. */
    if (c.v !== undefined) paso.to = { ...paso.to, speed: limpiar(c.v, VEL) }
    if (c.i !== undefined) paso.to = { ...paso.to, incline: limpiar(c.i, INCL) }
  }
  return true
}

/** Aplica los cambios en orden. Los que ya no encajan (el plan cambió) se descartan y se cuentan. */
export const aplicarCambios = <E extends Entreno>(
  e: E,
  cambios: Cambio[] = [],
): { entreno: E; descartados: number } => {
  if (!cambios.length) return { entreno: e, descartados: 0 }
  const pasos = copiar(e.steps)
  let descartados = 0
  for (const c of cambios) if (!aplicarUno(pasos, c)) descartados += 1
  return { entreno: { ...e, steps: pasos }, descartados }
}

/** Junta cambios seguidos al mismo campo del mismo paso, para no crecer sin fin. */
export const sumarCambio = (lista: Cambio[], c: Cambio): Cambio[] => {
  const ultimo = lista[lista.length - 1]
  const esSet = (x: Cambio): x is { p: string; s?: number; v?: number; i?: number } =>
    !('del' in x) && !('dup' in x) && !('mv' in x) && !('x' in x)
  if (ultimo && ultimo.p === c.p && esSet(ultimo) && esSet(c)) return [...lista.slice(0, -1), { ...ultimo, ...c }]
  if (ultimo && ultimo.p === c.p && 'x' in ultimo && 'x' in c) return [...lista.slice(0, -1), c]
  return [...lista, c]
}

/** Guarda los cambios de una sesión. Devuelve null si se pasaría del tope (el perfil tiene un tamaño máximo). */
export const conCambios = (r: Retoques | undefined, clave: string, cambios: Cambio[]): Retoques | null => {
  const e = { ...(r?.e ?? {}) }
  if (cambios.length) e[clave] = cambios
  else delete e[clave]
  if (cambios.length > MAX_CAMBIOS || Object.keys(e).length > MAX_SESIONES) return null
  return { ...r, e }
}

/** Solo vale el día en que se pidió. */
export const rapidoDeHoy = (r: Retoques | undefined, hoy: string) => (r?.hoy?.f === hoy ? r.hoy : undefined)

/** El ajuste rápido se traduce a lo que el generador del plan ya respeta: así nunca pasa los topes del nivel. */
export const ajusteRapido = (base: Ajuste, rapido?: { k: Rapido; min?: number }): Ajuste => {
  if (!rapido) return base
  const ritmo = base.ritmo ?? 1
  if (rapido.k === 'cansado') return { ...base, ritmo: ritmo * 0.9, minutos: (base.minutos ?? 1) * 0.8, inclExtra: 0 }
  if (rapido.k === 'duro') return { ...base, ritmo: ritmo * 1.05 }
  const min = rapido.min ?? 20
  return { ...base, maxMinutos: base.maxMinutos ? Math.min(base.maxMinutos, min) : min }
}

/** Con cansancio, además, la cuesta baja 2 puntos en los tramos de trabajo. */
export const suavizarCuesta = <E extends Entreno>(e: E): E => {
  const bajar = (pasos: Paso[]): Paso[] =>
    pasos.map((p) => {
      if (p.type === 'repeat') return { ...p, steps: bajar(p.steps) }
      if (p.intent === 'calentar' || p.intent === 'enfriar') return p
      if (p.type === 'steady') return { ...p, incline: Math.max(0, (p.incline ?? 0) - 2) }
      return {
        ...p,
        from: { ...p.from, incline: Math.max(0, (p.from.incline ?? 0) - 2) },
        to: { ...p.to, incline: Math.max(0, (p.to.incline ?? 0) - 2) },
      }
    })
  return { ...e, steps: bajar(e.steps) }
}

/** Al hacer la sesión o cerrar la semana, lo de otras semanas y el ajuste de un día ya pasado sobran. */
export const podar = (r: Retoques | undefined, semana: number, hoy: string): Retoques | undefined => {
  if (!r) return undefined
  const e = Object.fromEntries(Object.entries(r.e ?? {}).filter(([k]) => Number(k.split('-')[0]) >= semana))
  const nuevo: Retoques = {
    ...(Object.keys(e).length && { e }),
    ...(r.hoy?.f === hoy && { hoy: r.hoy }),
  }
  return Object.keys(nuevo).length ? nuevo : undefined
}
