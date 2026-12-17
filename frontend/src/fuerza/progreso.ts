/*
 * Progreso de fuerza: registro por serie, próxima carga por doble progresión (o siguiente peldaño con el
 * peso del cuerpo), regla de dolor, kcal netas estimadas y la regla de que una sesión solo cuenta si la
 * persona la confirma.
 *
 * - Doble progresión: se sube la carga cuando TODAS las series llegan al tope del rango con la reserva
 *   pedida; entonces se vuelve al mínimo del rango (práctica extendida; ACSM 2026 pide sobrecarga progresiva).
 * - Incrementos: +1-2,5 kg en tren superior y +2,5-5 kg en inferior; banda: la siguiente resistencia.
 * - Dolor (modelo de monitorización del dolor, práctica clínica de rodilla y tendón): hasta 5/10 durante el
 *   ejercicio vale si al día siguiente vuelve a lo normal; si no, se baja de peldaño.
 * - kcal netas = (MET - 1) × kg × horas: se descuenta el gasto en reposo (1 MET). Es una estimación.
 */
import type { SesionArmada } from './armar'
import { ejercicioDe } from './biblioteca'
import type { Ejercicio, Implemento } from './tipos'

export interface RegistroSerie {
  ejercicioId: string
  /** Repeticiones hechas (por lado si es unilateral). */
  reps?: number
  /** Segundos aguantados, en ejercicios por tiempo. */
  segundos?: number
  /** Carga externa, opcional (sin kg = peso del cuerpo o banda). */
  kg?: number
  /** "¿Cuántas más podrías haber hecho?" (0 a 4 o más). */
  rir?: number
  /** Dolor articular durante la serie, de 0 a 10. */
  dolor?: number
}

export interface RegistroSesion {
  programaId: string
  semana: number
  sesion: number
  /** Fecha ISO (AAAA-MM-DD). */
  fecha: string
  series: RegistroSerie[]
  /** Minutos reales, si la persona los registra. */
  minutos?: number
  /** Solo cuenta si la persona dice que la hizo; terminar un reloj no basta. */
  confirmada: boolean
}

export interface ObjetivoSerie {
  series: number
  repsMin: number
  repsMax: number
  rir: number
  segMin?: number
  segMax?: number
}

export type Accion = 'subir_carga' | 'mantener' | 'bajar_carga' | 'subir_peldano' | 'bajar_peldano' | 'mas_reps'

export interface Sugerencia {
  accion: Accion
  /** Ejercicio para la próxima vez (otro peldaño o el mismo). */
  ejercicioId: string
  /** Carga sugerida, si se usó carga externa. */
  kg?: number
  motivo: string
}

export const nuevaSesion = (datos: Omit<RegistroSesion, 'confirmada' | 'series'>): RegistroSesion => ({
  ...datos,
  series: [],
  confirmada: false,
})

export const anotarSerie = (r: RegistroSesion, s: RegistroSerie): RegistroSesion => ({ ...r, series: [...r.series, s] })

export const confirmarSesion = (r: RegistroSesion): RegistroSesion => ({ ...r, confirmada: true })

/** Cuenta para rachas, metas y logros solo si la persona la confirmó y anotó al menos una serie. */
export const sesionCuenta = (r: RegistroSesion): boolean => r.confirmada && r.series.length > 0

export const sesionesQueCuentan = (rs: RegistroSesion[]): RegistroSesion[] => rs.filter(sesionCuenta)

/* ---------------------------------------------------------------- Cargas */

type Tipo = 'barra' | 'mancuernas' | 'kettlebell' | 'maquina' | 'banda' | 'cuerpo'

const MAQUINAS: Implemento[] = [
  'polea',
  'jalon',
  'remo_sentado',
  'prensa',
  'hack',
  'smith',
  'maquina_extension',
  'maquina_curl_femoral',
  'maquina_pecho',
  'maquina_hombro',
  'maquina_gemelo',
  'maquina_hip_thrust',
  'abductora',
  'aductora',
]

/** Con qué se carga el ejercicio: el implemento usado, o el primero que dé carga. */
export const tipoDeCarga = (e: Ejercicio, usado?: Implemento): Tipo => {
  const lista = usado ? [usado] : e.implementos.flat()
  if (lista.includes('barra')) return 'barra'
  if (lista.includes('mancuernas')) return 'mancuernas'
  if (lista.includes('kettlebell')) return 'kettlebell'
  if (lista.some((i) => MAQUINAS.includes(i))) return 'maquina'
  if (lista.includes('banda') || lista.includes('minibanda')) return 'banda'
  return 'cuerpo'
}

/** Próximo salto de carga en kg: mayor en el tren inferior, menor en el superior. */
export const incrementoKg = (e: Ejercicio, usado?: Implemento): number => {
  const inferior = e.region === 'pierna_gluteo'
  switch (tipoDeCarga(e, usado)) {
    case 'barra':
    case 'maquina':
      return inferior ? 5 : 2.5
    case 'mancuernas':
      return inferior ? 2 : 1
    case 'kettlebell':
      return 4
    default:
      return 0
  }
}

const redondear = (kg: number) => Math.max(0, Math.round(kg * 2) / 2)

/**
 * Qué hacer la próxima vez con este ejercicio, a partir de las series de hoy.
 * 1. Dolor mayor de 5/10: bajar de peldaño o de carga.
 * 2. Todas las series al tope del rango con la reserva pedida: subir carga o peldaño.
 * 3. La mayoría por debajo del mínimo: bajar.
 * 4. Si no, mantener y sumar repeticiones.
 */
export const sugerirSiguiente = (
  ejercicioId: string,
  objetivo: ObjetivoSerie,
  series: RegistroSerie[],
  opciones: { implementos?: Implemento[]; usado?: Implemento } = {},
): Sugerencia => {
  const e = ejercicioDe(ejercicioId)
  if (!e) throw new Error(`Ejercicio desconocido: ${ejercicioId}`)
  const mias = series.filter((s) => s.ejercicioId === ejercicioId)
  const kg = mias.map((s) => s.kg).find((k) => k !== undefined && k > 0)
  const porTiempo = e.tipo === 'tiempo'
  const valor = (s: RegistroSerie) => (porTiempo ? (s.segundos ?? 0) : (s.reps ?? 0))
  const tope = porTiempo ? (objetivo.segMax ?? 40) : objetivo.repsMax
  const minimo = porTiempo ? (objetivo.segMin ?? 20) : objetivo.repsMin
  const disponible = (id: string | null): id is string => {
    if (!id) return false
    const otro = ejercicioDe(id)
    if (!otro) return false
    return !opciones.implementos || otro.implementos.some((alt) => alt.every((i) => opciones.implementos!.includes(i)))
  }
  const paso = incrementoKg(e, opciones.usado)

  if (!mias.length) return { accion: 'mantener', ejercicioId, kg, motivo: 'No hay series anotadas de este ejercicio.' }

  if (mias.some((s) => (s.dolor ?? 0) > 5)) {
    if (disponible(e.regresion)) {
      return { accion: 'bajar_peldano', ejercicioId: e.regresion, motivo: 'Dolió más de 5 de 10: baja un peldaño.' }
    }
    return {
      accion: 'bajar_carga',
      ejercicioId,
      kg: kg !== undefined ? redondear(kg * 0.8) : undefined,
      motivo: 'Dolió más de 5 de 10: baja la carga o acorta el recorrido. Si sigue, consulta.',
    }
  }

  const completas = mias.length >= objetivo.series
  const reservaOk = mias.every((s) => s.rir === undefined || s.rir >= objetivo.rir - 1)
  if (completas && reservaOk && mias.every((s) => valor(s) >= tope)) {
    if (kg !== undefined && paso > 0) {
      return {
        accion: 'subir_carga',
        ejercicioId,
        kg: redondear(kg + paso),
        motivo: `Llegaste al tope: sube ${paso} kg y vuelve a ${minimo}.`,
      }
    }
    if (disponible(e.progresion)) {
      return {
        accion: 'subir_peldano',
        ejercicioId: e.progresion,
        motivo: 'Llegaste al tope: pasa al siguiente peldaño.',
      }
    }
    if (tipoDeCarga(e, opciones.usado) === 'banda') {
      return { accion: 'subir_carga', ejercicioId, motivo: 'Llegaste al tope: usa una banda más dura o acórtala.' }
    }
    return { accion: 'mas_reps', ejercicioId, kg, motivo: 'Llegaste al tope: añade una pausa o baja más lento.' }
  }

  const bajas = mias.filter((s) => valor(s) < minimo).length
  if (bajas > mias.length / 2) {
    if (kg !== undefined && paso > 0) {
      return {
        accion: 'bajar_carga',
        ejercicioId,
        kg: redondear(kg - paso),
        motivo: 'No llegaste al mínimo: baja un poco la carga.',
      }
    }
    if (disponible(e.regresion)) {
      return { accion: 'bajar_peldano', ejercicioId: e.regresion, motivo: 'No llegaste al mínimo: baja un peldaño.' }
    }
  }
  return {
    accion: 'mantener',
    ejercicioId,
    kg,
    motivo: `Repite la carga y suma repeticiones hasta ${tope} en todas las series.`,
  }
}

/** Regla de dolor: seguir, bajar de peldaño o parar y consultar. */
export const reglaDolor = (
  dolorDurante: number,
  volvioALoNormalEn24h: boolean,
): 'seguir' | 'bajar_peldano' | 'consultar' => {
  if (dolorDurante >= 8) return 'consultar'
  if (dolorDurante > 5 || !volvioALoNormalEn24h) return 'bajar_peldano'
  return 'seguir'
}

/* ---------------------------------------------------------------- Calorías */

export interface Estimacion {
  kcal: number
  /** Siempre true: son calorías estimadas con MET, no medidas. */
  estimado: true
}

/** kcal netas = (MET - 1) × kg × horas. */
export const kcalNetas = (met: number, kgCorporal: number, minutos: number): Estimacion => ({
  kcal: Math.max(0, Math.round((met - 1) * kgCorporal * (minutos / 60))),
  estimado: true,
})

/** MET de circuito del Compendio 2024: 02035 con material, 02032 solo con el cuerpo. */
const MET_CIRCUITO = 5.0
const MET_CIRCUITO_CUERPO = 6.0
const MET_CALENTAMIENTO = 3.0

/**
 * kcal netas de una sesión armada. Los MET de fuerza del Compendio ya incluyen los descansos, así que cada
 * ejercicio cuenta con su tiempo total. Si se dan los minutos reales, se reparte en esa proporción.
 */
export const kcalNetasSesion = (s: SesionArmada, kgCorporal: number, minutosReales?: number): Estimacion => {
  const escala = minutosReales && s.minutos ? minutosReales / s.minutos : 1
  if (s.circuito) {
    const sinMaterial = s.ejercicios.every((x) => x.ejercicio.implementos.some((alt) => alt.length === 0))
    return kcalNetas(sinMaterial ? MET_CIRCUITO_CUERPO : MET_CIRCUITO, kgCorporal, s.minutos * escala)
  }
  const calentar = kcalNetas(MET_CALENTAMIENTO, kgCorporal, 5 * escala).kcal
  const trabajo = s.ejercicios.reduce((total, x) => {
    const lados = x.ejercicio.porLado ? 2 : 1
    const porSerie =
      x.ejercicio.tipo === 'tiempo' ? ((x.segMin + x.segMax) / 2) * lados : ((x.repsMin + x.repsMax) / 2) * 3.5 * lados
    const minutos = (x.series * porSerie + (x.series - 1) * x.descanso + 30) / 60
    return total + (x.ejercicio.met - 1) * kgCorporal * ((minutos * escala) / 60)
  }, 0)
  return { kcal: Math.round(calentar + trabajo), estimado: true }
}
