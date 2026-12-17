/*
 * Arma la sesión del día de un programa: para cada hueco elige el mejor ejercicio que la persona puede
 * hacer con las herramientas que eligió al empezar, a su nivel, y le pone series, repeticiones, descanso y
 * reserva. También ordena el catálogo de programas para sugerir.
 */
import { BIBLIOTECA, DIFICULTAD_POR_NIVEL, ejercicioDe, puedeHacerse, soloCuerpo } from './biblioteca'
import {
  Circuito,
  DOSIS_TECNICA,
  Dosis,
  DosisRol,
  FACTOR_DESCARGA,
  Hueco,
  Objetivo,
  PROGRAMAS,
  PlantillaSesion,
  Programa,
  programaDe,
} from './programas'
import type { CargaRodilla, Ejercicio, Implemento, Lugar, NivelPersona } from './tipos'

export type Fase = 'tecnica' | 'normal' | 'descarga'

export interface OpcionesSesion {
  programa: Programa | string
  nivel: NivelPersona
  /** Las herramientas que la persona eligió al empezar el programa. */
  implementos: Implemento[]
  /** Semana del programa, desde 1. */
  semana: number
  /** Sesión dentro de la semana, desde 1. */
  sesion: number
  lugar?: Lugar
  /** Nada que cargue mucho la rodilla y preferir lo que la carga poco. */
  cuidarRodilla?: boolean
  /** Preferir ejercicios de pie o en banco a los de suelo. */
  evitarSuelo?: boolean
  /** Elecciones de la persona o peldaños ganados: clave del hueco ('A0', 'B3'...) → id de ejercicio. */
  elegidos?: Record<string, string>
}

export interface EjercicioDeSesion {
  /** Plantilla y posición del hueco: 'A0', 'A1'... Sirve para guardar cambios y peldaños. */
  clave: string
  hueco: Hueco
  ejercicio: Ejercicio
  series: number
  repsMin: number
  repsMax: number
  /** Para ejercicios por tiempo. */
  segMin: number
  segMax: number
  rir: number
  descanso: number
  /** Otros del mismo patrón que se pueden hacer con estas herramientas, del más parecido al menos. */
  alternativas: Ejercicio[]
}

export interface SesionArmada {
  programaId: string
  semana: number
  sesion: number
  plantilla: PlantillaSesion['id']
  nombre: string
  fase: Fase
  formato: Programa['formato']
  circuito?: Circuito
  ejercicios: EjercicioDeSesion[]
  /** Minutos aproximados con 5 de calentamiento. */
  minutos: number
  avisos: string[]
}

/** Implementos que solo sirven de apoyo: no ponen carga. */
const SOPORTES: Implemento[] = [
  'silla',
  'banco',
  'escalon',
  'colchoneta',
  'barra_dominadas',
  'rueda',
  'paralelas',
  'banco_hiperextension',
]

const ORDEN_RODILLA: Record<CargaRodilla, number> = { baja: 0, media: 1, alta: 2 }
const CALENTAMIENTO_MIN = 5
/** Segundos por repetición controlada y por cambio de ejercicio. */
const SEG_REP = 3.5
const CAMBIO = 30

const resolver = (p: Programa | string): Programa => {
  const programa = typeof p === 'string' ? programaDe(p) : p
  if (!programa) throw new Error(`Programa desconocido: ${String(p)}`)
  return programa
}

/** Qué plantilla toca: se rota por orden a lo largo de las semanas (A-B-A, B-A-B...). */
export const plantillaDe = (programa: Programa, semana: number, sesion: number): PlantillaSesion => {
  const n = (Math.max(1, semana) - 1) * programa.diasPorSemana + (Math.max(1, sesion) - 1)
  return programa.sesiones[n % programa.sesiones.length]
}

export const faseDe = (programa: Programa, nivel: NivelPersona, semana: number): Fase => {
  if (semana <= (programa.faseTecnica[nivel] ?? 0)) return 'tecnica'
  if (programa.descargas.includes(semana)) return 'descarga'
  return 'normal'
}

/** Si el nivel no está en el programa, el más cercano que sí. */
const nivelUsable = (programa: Programa, nivel: NivelPersona): NivelPersona => {
  if (programa.dosis[nivel]) return nivel
  const orden: NivelPersona[] = ['principiante', 'intermedio', 'avanzado']
  const i = orden.indexOf(nivel)
  return [...orden]
    .sort((a, b) => Math.abs(orden.indexOf(a) - i) - Math.abs(orden.indexOf(b) - i))
    .find((n) => programa.dosis[n])!
}

interface Criterio {
  hueco: Hueco
  nivel: NivelPersona
  implementos: Implemento[]
  fase: Fase
  rodillaMax: CargaRodilla
  cuidarRodilla: boolean
  evitarSuelo: boolean
  lugar?: Lugar
}

const permitido = (e: Ejercicio, c: Criterio): boolean =>
  c.hueco.patrones.includes(e.patron) &&
  puedeHacerse(e, c.implementos) &&
  ORDEN_RODILLA[e.rodilla] <= ORDEN_RODILLA[c.rodillaMax]

/** Alguna alternativa que la persona puede hacer usa uno de esos implementos. */
const usaAlguno = (e: Ejercicio, preferidos: Implemento[], hay: Implemento[]): boolean =>
  e.implementos.some((alt) => alt.every((i) => hay.includes(i)) && alt.some((i) => preferidos.includes(i)))

/** Menos es mejor. Pesa: patrón preferido, cercanía a la dificultad ideal, aislado en hueco principal, etc. */
const puntaje = (e: Ejercicio, c: Criterio): number => {
  const rango = DIFICULTAD_POR_NIVEL[c.nivel]
  const ideal = c.fase === 'tecnica' ? rango.min : rango.ideal
  /* Con carga externa (o en aislamiento) la dificultad la pone el peso: ir por debajo del ideal casi no resta. */
  const conCarga =
    e.aislado ||
    e.implementos.every((alt) => alt.some((i) => i !== 'banda' && i !== 'minibanda' && !SOPORTES.includes(i)))
  let p = e.nivel > ideal ? (e.nivel - ideal) * 2 : (ideal - e.nivel) * (conCarga ? 0.5 : 2)
  if (e.nivel > rango.max) p += 3
  if (e.nivel < rango.min && !conCarga) p += 1
  /* El segundo patrón del hueco es un plan B: solo si el primero no tiene nada bueno. */
  p += c.hueco.patrones.indexOf(e.patron) * 4
  if (e.aislado && c.hueco.rol === 'principal') p += 4
  if (c.lugar === 'gimnasio' && !soloCuerpo(e)) p -= 0.5
  if (c.evitarSuelo && e.enSuelo) p += 3
  if (c.cuidarRodilla) p += ORDEN_RODILLA[e.rodilla]
  if (e.imagen) p -= 0.1
  return p
}

const ordenar = (candidatos: Ejercicio[], c: Criterio): Ejercicio[] =>
  [...candidatos].sort((a, b) => puntaje(a, c) - puntaje(b, c) || a.id.localeCompare(b.id))

/** Dosis del hueco según fase, rol y nivel. */
const dosisDe = (programa: Programa, nivel: NivelPersona, fase: Fase, hueco: Hueco): DosisRol => {
  const tabla: Dosis = fase === 'tecnica' ? DOSIS_TECNICA : programa.dosis[nivel]!
  const base = tabla[hueco.rol]
  if (fase !== 'descarga') return base
  return { ...base, series: Math.max(1, Math.round(base.series * FACTOR_DESCARGA)), rir: base.rir + 1 }
}

const segundosDe = (x: Omit<EjercicioDeSesion, 'alternativas' | 'clave' | 'hueco'>): number => {
  const lados = x.ejercicio.porLado ? 2 : 1
  const trabajo =
    x.ejercicio.tipo === 'tiempo'
      ? ((x.segMin + x.segMax) / 2) * lados
      : ((x.repsMin + x.repsMax) / 2) * SEG_REP * lados
  return x.series * trabajo + (x.series - 1) * x.descanso + CAMBIO
}

/** Minutos de una sesión ya armada (con calentamiento). */
export const minutosDe = (ejercicios: EjercicioDeSesion[], circuito?: Circuito): number => {
  if (circuito) {
    const vuelta = ejercicios.length * (circuito.trabajo + circuito.pausa)
    const total = circuito.vueltas * vuelta + (circuito.vueltas - 1) * circuito.pausaVuelta
    return Math.round(total / 60 + CALENTAMIENTO_MIN)
  }
  return Math.round(ejercicios.reduce((s, x) => s + segundosDe(x), 0) / 60 + CALENTAMIENTO_MIN)
}

/** Otros ejercicios del mismo patrón que se pueden hacer con esas herramientas, ordenados por parecido. */
export const alternativasDe = (
  id: string,
  implementos: Implemento[],
  opciones: { nivel?: NivelPersona; cuidarRodilla?: boolean; patrones?: Ejercicio['patron'][] } = {},
): Ejercicio[] => {
  const base = ejercicioDe(id)
  if (!base) return []
  const c: Criterio = {
    hueco: { patrones: opciones.patrones ?? [base.patron], rol: base.aislado ? 'accesorio' : 'principal' },
    nivel: opciones.nivel ?? 'intermedio',
    implementos,
    fase: 'normal',
    rodillaMax: opciones.cuidarRodilla ? 'media' : 'alta',
    cuidarRodilla: !!opciones.cuidarRodilla,
    evitarSuelo: false,
  }
  return ordenar(
    BIBLIOTECA.filter((e) => e.id !== id && permitido(e, c)),
    c,
  ).sort((a, b) => Math.abs(a.nivel - base.nivel) - Math.abs(b.nivel - base.nivel))
}

/**
 * Sesión concreta de un programa: plantilla que toca, fase (técnica, normal o descarga), y para cada hueco el
 * mejor ejercicio disponible, su dosis y alternativas. Si un hueco no tiene ningún ejercicio posible con
 * esas herramientas, se omite y se avisa.
 */
export const armarSesion = (op: OpcionesSesion): SesionArmada => {
  const programa = resolver(op.programa)
  const nivel = nivelUsable(programa, op.nivel)
  const avisos: string[] = [...programa.avisos]
  if (nivel !== op.nivel) avisos.push(`Este programa no tiene dosis para tu nivel; se usa la de ${nivel}.`)
  const semana = Math.min(Math.max(1, op.semana), programa.semanas)
  const plantilla = plantillaDe(programa, semana, op.sesion)
  const fase = faseDe(programa, nivel, semana)
  if (fase === 'tecnica')
    avisos.push('Fase técnica: carga baja, aprende el movimiento y deja 3-4 repeticiones en reserva.')
  if (fase === 'descarga') avisos.push('Semana de descarga: menos series y más reserva para recuperar.')
  const rodillaPrograma = programa.rodillaMax ?? 'alta'
  const usados = new Set<string>()
  const ejercicios: EjercicioDeSesion[] = []

  plantilla.huecos.forEach((hueco, i) => {
    if (hueco.desdeSemana && semana < hueco.desdeSemana) return
    if (hueco.hastaSemana && semana > hueco.hastaSemana) return
    const clave = `${plantilla.id}${i}`
    const topes = [rodillaPrograma, hueco.rodillaMax ?? 'alta', op.cuidarRodilla ? 'media' : 'alta'] as CargaRodilla[]
    const c: Criterio = {
      hueco,
      nivel,
      implementos: op.implementos,
      fase,
      rodillaMax: topes.reduce((a, b) => (ORDEN_RODILLA[a] <= ORDEN_RODILLA[b] ? a : b)),
      cuidarRodilla: !!op.cuidarRodilla,
      evitarSuelo: !!op.evitarSuelo,
      lugar: op.lugar,
    }
    const posibles = ordenar(
      BIBLIOTECA.filter((e) => permitido(e, c)),
      c,
    )
    /* Lo que el programa prefiere (la barra en un programa de barra) manda si la persona lo tiene. */
    const preferidos = hueco.prefiere?.length
      ? posibles.filter((e) => usaAlguno(e, hueco.prefiere!, op.implementos))
      : []
    const lista = preferidos.length ? preferidos : posibles
    const pedido = op.elegidos?.[clave]
    const elegidoPorPersona = pedido ? posibles.find((e) => e.id === pedido) : undefined
    const ejercicio = elegidoPorPersona ?? lista.find((e) => !usados.has(e.id)) ?? lista[0]
    if (!ejercicio) {
      avisos.push(`Sin ejercicio para «${hueco.enfasis ?? hueco.patrones.join(' o ')}» con tus herramientas: se omite.`)
      return
    }
    usados.add(ejercicio.id)
    const base = dosisDe(programa, nivel, fase, hueco)
    /* En circuito cada estación es tiempo de trabajo: tantas series como vueltas y la pausa como descanso. */
    const enCircuito = programa.formato === 'circuito' && fase !== 'tecnica' ? programa.circuito?.[nivel] : undefined
    const dosis = enCircuito
      ? {
          ...base,
          series: enCircuito.vueltas,
          descanso: enCircuito.pausa,
          segMin: enCircuito.trabajo,
          segMax: enCircuito.trabajo,
        }
      : base
    ejercicios.push({
      clave,
      hueco,
      ejercicio,
      series: dosis.series,
      repsMin: dosis.repsMin,
      repsMax: dosis.repsMax,
      segMin: dosis.segMin,
      segMax: dosis.segMax,
      rir: dosis.rir,
      descanso: dosis.descanso,
      alternativas: posibles.filter((e) => e.id !== ejercicio.id),
    })
  })

  const circuito = programa.formato === 'circuito' && fase !== 'tecnica' ? programa.circuito?.[nivel] : undefined
  return {
    programaId: programa.id,
    semana,
    sesion: op.sesion,
    plantilla: plantilla.id,
    nombre: plantilla.nombre,
    fase,
    formato: circuito ? 'circuito' : 'series',
    circuito,
    ejercicios,
    minutos: minutosDe(ejercicios, circuito),
    avisos,
  }
}

/* ---------------------------------------------------------------- Sugerir programas */

export interface FiltroProgramas {
  lugar?: Lugar
  nivel?: NivelPersona
  objetivo?: Objetivo
  /** Solo cambia el orden, nunca qué programas aparecen. */
  sexo: 'M' | 'F' | 'X'
  cuidarRodilla?: boolean
}

export interface Sugerencias {
  programas: Programa[]
  /** Un único recomendado si hay algún criterio para elegirlo; null si no. */
  recomendado: string | null
}

/** Inclinación de orden por sexo, siempre menor que cualquier criterio que la persona haya dado. */
const AFINIDAD_SEXO: Record<FiltroProgramas['sexo'], Objetivo | null> = {
  F: 'pierna_gluteo',
  M: 'tren_superior',
  X: null,
}

const ORDEN_BASE = PROGRAMAS.map((p) => p.id)

export const sugerirProgramas = (f: FiltroProgramas): Sugerencias => {
  const pasan = PROGRAMAS.filter(
    (p) =>
      (!f.lugar || p.lugares.includes(f.lugar)) &&
      (!f.nivel || p.niveles.includes(f.nivel)) &&
      (!f.objetivo || p.objetivos.includes(f.objetivo)),
  )
  const valor = (p: Programa): number => {
    let v = 0
    if (f.objetivo && p.objetivos[0] === f.objetivo) v += 3
    if (f.nivel && p.niveles[0] === f.nivel) v += 1
    if (f.nivel === 'principiante' && (p.faseTecnica.principiante ?? 0) > 0) v += 1
    if (f.nivel && p.niveles.length === 1 && p.niveles[0] === f.nivel) v += 0.5
    if (f.lugar && p.lugares[0] === f.lugar) v += 0.5
    if (f.cuidarRodilla) v += p.objetivos.includes('rodilla') ? 3 : p.rodillaMax ? 1 : 0
    /* Los complementos cortos no se recomiendan como programa principal. */
    if (p.minutos[1] <= 20) v -= 2
    const afin = AFINIDAD_SEXO[f.sexo]
    if (afin && p.objetivos.includes(afin)) v += 0.25
    return v
  }
  const programas = [...pasan].sort(
    (a, b) => valor(b) - valor(a) || ORDEN_BASE.indexOf(a.id) - ORDEN_BASE.indexOf(b.id),
  )
  const hayCriterio = !!(f.nivel || f.objetivo || f.cuidarRodilla)
  return { programas, recomendado: hayCriterio && programas.length ? programas[0].id : null }
}
