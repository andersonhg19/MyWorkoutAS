/* El programa de fuerza que la persona eligió: se guarda en el perfil (viaja entre dispositivos). La persona elige
   programa, nivel, lugar y herramientas UNA vez, al empezar; la app arma cada sesión con eso. Al confirmar una
   sesión, la doble progresión decide la carga o el peldaño de la próxima (fuerza/progreso.ts). */
import { armarSesion, ejercicioDe, programaDe, sugerirSiguiente } from '../fuerza'
import type { RegistroSerie, SesionArmada } from '../fuerza'
import type { Implemento, Lugar, NivelPersona } from '../fuerza/tipos'
import type { Paso, Rutina } from '../rutinas'

export interface Ultima {
  kg?: number
  reps?: number
  seg?: number
  fecha: string
  /** Lo que conviene la próxima vez, en una frase. */
  nota?: string
}

export interface MiFuerza {
  id: string
  nivel: NivelPersona
  lugar: Lugar
  implementos: Implemento[]
  cuidarRodilla?: boolean
  evitarSuelo?: boolean
  /** La que toca: semana y sesión dentro de la semana, desde 1. */
  semana: number
  sesion: number
  /** Cambios de ejercicio y peldaños ganados: clave del hueco → id. */
  elegidos?: Record<string, string>
  ultimas?: Record<string, Ultima>
  hechas: number
  empezo: string
  terminado?: boolean
}

export const empezarPrograma = (
  d: Omit<MiFuerza, 'semana' | 'sesion' | 'hechas' | 'elegidos' | 'ultimas'>,
): MiFuerza => ({ ...d, semana: 1, sesion: 1, hechas: 0 })

export const sesionDeHoy = (m: MiFuerza): SesionArmada | null => {
  const programa = programaDe(m.id)
  if (!programa) return null
  return armarSesion({
    programa,
    nivel: m.nivel,
    implementos: m.implementos,
    semana: Math.min(m.semana, programa.semanas),
    sesion: m.sesion,
    lugar: m.lugar,
    cuidarRodilla: m.cuidarRodilla,
    evitarSuelo: m.evitarSuelo,
    elegidos: m.elegidos,
  })
}

/** Pasa a la sesión siguiente; al acabar la última semana, el programa queda terminado. */
export const avanzar = (m: MiFuerza): MiFuerza => {
  const programa = programaDe(m.id)
  const dias = programa?.diasPorSemana ?? 3
  const semanas = programa?.semanas ?? 1
  const ultimaDeLaSemana = m.sesion >= dias
  const semana = ultimaDeLaSemana ? m.semana + 1 : m.semana
  return {
    ...m,
    hechas: m.hechas + 1,
    sesion: ultimaDeLaSemana ? 1 : m.sesion + 1,
    semana: Math.min(semana, semanas),
    terminado: semana > semanas || undefined,
  }
}

/** Lo hecho en la sesión manda en la próxima: carga, peldaño o más repeticiones. */
export const aplicarProgreso = (m: MiFuerza, s: SesionArmada, series: RegistroSerie[], fecha: string): MiFuerza => {
  const elegidos = { ...(m.elegidos ?? {}) }
  const ultimas = { ...(m.ultimas ?? {}) }
  for (const e of s.ejercicios) {
    const mias = series.filter((x) => x.ejercicioId === e.ejercicio.id)
    if (!mias.length) continue
    const sug = sugerirSiguiente(
      e.ejercicio.id,
      { series: e.series, repsMin: e.repsMin, repsMax: e.repsMax, rir: e.rir, segMin: e.segMin, segMax: e.segMax },
      mias,
      { implementos: m.implementos },
    )
    if (sug.ejercicioId !== e.ejercicio.id && ejercicioDe(sug.ejercicioId)) elegidos[e.clave] = sug.ejercicioId
    const ultima = mias[mias.length - 1]
    ultimas[sug.ejercicioId] = {
      kg: sug.kg ?? ultima.kg,
      reps: ultima.reps,
      seg: ultima.segundos,
      fecha,
      nota: sug.motivo.slice(0, 120),
    }
  }
  /* Solo las últimas 40 para que el perfil no crezca sin fin. */
  const recientes = Object.entries(ultimas)
    .sort((a, b) => b[1].fecha.localeCompare(a[1].fecha))
    .slice(0, 40)
  return { ...m, elegidos, ultimas: Object.fromEntries(recientes) }
}

/** Un circuito por tiempo se hace con el reloj de las rutinas: trabajo, pausa y vueltas con voz. */
export const circuitoARutina = (s: SesionArmada): Rutina | null => {
  const c = s.circuito
  if (s.formato !== 'circuito' || !c) return null
  const pasos: Paso[] = [
    { tipo: 'calentar', seg: 300, nombre: 'Calienta', como: 'Marcha suave y mueve brazos y cadera.', pose: 'corre' },
  ]
  for (let v = 0; v < c.vueltas; v++) {
    s.ejercicios.forEach((e, n) => {
      pasos.push({
        tipo: 'trabajo',
        seg: c.trabajo,
        nombre: e.ejercicio.nombre,
        como: e.ejercicio.tecnica.pasos[0] ?? '',
        pose: 'pesa',
      })
      const ultimo = n === s.ejercicios.length - 1
      if (!ultimo) pasos.push({ tipo: 'pausa', seg: c.pausa, nombre: 'Pausa', como: '', pose: 'descansa' })
      else if (v < c.vueltas - 1)
        pasos.push({
          tipo: 'pausa',
          seg: c.pausaVuelta,
          nombre: 'Pausa entre vueltas',
          como: 'Respira y toma agua.',
          pose: 'descansa',
        })
    })
  }
  pasos.push({
    tipo: 'enfriar',
    seg: 180,
    nombre: 'Estira',
    como: 'Estira suave piernas, espalda y brazos.',
    pose: 'descansa',
  })
  const met = s.ejercicios.reduce((a, e) => a + e.ejercicio.met, 0) / Math.max(1, s.ejercicios.length)
  return { id: `F-${s.programaId}`, nombre: s.nombre, categoria: 'fuerza', nivel: 2, resumen: '', met, pasos }
}
