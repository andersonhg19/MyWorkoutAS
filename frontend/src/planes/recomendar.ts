/* La persona elige el plan de una lista. Aquí solo se ordena, se marca como mucho uno como recomendado (cuando la
   evidencia lo respalda para su objetivo) y se bloquea lo que el cribado de salud no permite. No se usan las respuestas
   del formulario (cuánto se mueve, qué busca, si corre, minutos o días): solo lo que la persona filtra. */
import { NIVELES, PLANES, planDe } from './catalogo'
import type { ResultadoCribado } from './cribado'
import { soloSuave } from './cribado'
import { Referencias, referenciasDe, topeMet } from './niveles'
import { FichaSuelta, SUELTAS } from './sueltas'
import type { Evidencia, IdPlan, NivelPlan, Objetivo, PerfilDeEntreno, Plan, Sexo, TipoPlan } from './tipos'

export interface Filtro {
  objetivo?: Objetivo
  tipo?: TipoPlan
  nivel?: NivelPlan
  sexo: Sexo
  /** Solo para bloquear por seguridad. Sin cribado no se bloquea nada. */
  cribado?: ResultadoCribado | null
  edad?: number
  embarazo?: boolean
}

export interface Sugerencia {
  plan: Plan
  /** El nivel pedido si el plan lo tiene; si no, el más cercano. */
  nivel: NivelPlan
  recomendado: boolean
  /** Por qué aparece así: evidencia, nivel, avisos. */
  porque: string[]
  /** Velocidades de referencia de ese nivel para su sexo (sin ajustar por estatura) y el tope de esfuerzo. */
  ritmos: Referencias
  topeMet: number
  /** Motivo de seguridad por el que no conviene empezarlo; null si puede. */
  bloqueo: string | null
}

export interface Sugerencias {
  sugerencias: Sugerencia[]
  recomendado: Sugerencia | null
  /** Por qué ese recomendado, o por qué ninguno. */
  porque: string
}

/*
 * Qué plan respalda la evidencia para cada objetivo y nivel. Sin entrada = no hay evidencia suficiente para
 * recomendar uno: la persona elige.
 *  - salud: OMS 2020 (150–300 min). Quien empieza, el programa del NHLBI, que llega a 150 min.
 *  - peso: ACSM (Donnelly 2009) y Jayedi 2024: volumen de 150 a 250–300 min. Quien empieza, primero el NHLBI.
 *  - mantener: ACSM, más de 250 min por semana. A quien empieza le falta base: ninguno.
 *  - glucosa: metaanálisis de caminatas ligeras tras comer (Buffey 2022).
 *  - vo2: 4×4 (Helgerud 2007; Schjerve 2008); quien empieza, intervalos 3+3 (Nemoto 2007).
 *  - empezar a correr y 5 km para principiante: el programa público de 9 semanas, muy usado y gradual.
 *  - 5 km para intermedio o avanzado, 10 km y media maratón: solo hay planes de entrenador; ninguno.
 */
type Respaldo = Partial<Record<NivelPlan, IdPlan>>
const RESPALDO: Record<Objetivo, Respaldo> = {
  salud: { principiante: 'primeros-pasos', intermedio: 'salud-oms', avanzado: 'salud-oms' },
  peso: { principiante: 'primeros-pasos', intermedio: 'quemar-grasa', avanzado: 'quemar-grasa' },
  mantener: { intermedio: 'mantener-peso', avanzado: 'mantener-peso' },
  glucosa: { principiante: 'paseo-comida', intermedio: 'paseo-comida', avanzado: 'paseo-comida' },
  vo2: { principiante: 'intervalos-3-3', intermedio: '4x4-cuesta', avanzado: '4x4-cuesta' },
  empezar_a_correr: { principiante: 'cero-a-5k', intermedio: 'cero-a-5k', avanzado: 'cero-a-5k' },
  cinco_k: { principiante: 'cero-a-5k' },
  diez_k: {},
  media: {},
}
/** Si la persona pidió correr, el 4×4 corriendo. */
const RESPALDO_CORRIENDO: Partial<Record<Objetivo, Respaldo>> = {
  vo2: { intermedio: '4x4-vo2', avanzado: '4x4-vo2' },
}

const POR_QUE_RECOMENDADO: Record<Objetivo, string> = {
  salud: 'La OMS recomienda 150 a 300 minutos moderados por semana; este plan te lleva ahí.',
  peso: 'Para bajar de peso, el ACSM pide subir poco a poco hasta más de 250 minutos por semana.',
  mantener: 'Para no recuperar el peso perdido, el ACSM pide más de 250 minutos por semana.',
  glucosa: 'Caminar suave después de comer baja el pico de azúcar en los estudios.',
  vo2: 'Los intervalos largos mejoran la capacidad aeróbica más que el trabajo continuo en los ensayos.',
  empezar_a_correr: 'Es un programa público muy usado: alterna correr y caminar y sube poco a poco.',
  cinco_k: 'Es un programa público muy usado: alterna correr y caminar y sube poco a poco.',
  diez_k: '',
  media: '',
}
const SIN_RECOMENDADO: Partial<Record<Objetivo, string>> = {
  mantener: 'Mantener pide más de 250 minutos por semana: empieza por «Primeros pasos» y elige después.',
  cinco_k: 'Para mejorar tus 5 km solo hay planes de entrenador, sin ensayos: elige el que te guste.',
  diez_k: 'Para 10 km solo hay planes de entrenador, sin ensayos: elige el que te guste.',
  media: 'Para media maratón solo hay planes de entrenador, sin ensayos: elige el que te guste.',
}

const PESO_EVIDENCIA: Record<Evidencia, number> = { alta: 3, media: 2, baja: 1 }
const TEXTO_EVIDENCIA: Record<Evidencia, string> = {
  alta: 'Evidencia alta: guías y metaanálisis.',
  media: 'Evidencia media: ensayos o programas públicos.',
  baja: 'Evidencia baja: plan de entrenador o estudio de una sola sesión.',
}

const nivelCercano = (plan: Plan, nivel: NivelPlan): NivelPlan => {
  if (plan.niveles.includes(nivel)) return nivel
  const i = NIVELES.indexOf(nivel)
  return [...plan.niveles].sort((a, b) => Math.abs(NIVELES.indexOf(a) - i) - Math.abs(NIVELES.indexOf(b) - i))[0]
}

/** Motivo de seguridad para no empezar el plan, o null. */
export const bloqueoDe = (plan: Plan, f: Pick<Filtro, 'cribado' | 'edad' | 'embarazo'>): string | null => {
  const c = f.cribado
  if (f.edad !== undefined && f.edad < 14) return 'La app es para mayores de 14 años.'
  if (c?.resultado === 'consulta') {
    return `Consulta con un profesional antes de empezar${c.motivos.length ? `: ${c.motivos.join('; ')}` : ''}.`
  }
  const suave = c?.resultado === 'solo_suave' || soloSuave({ edad: f.edad ?? 30, embarazo: f.embarazo ?? false })
  if (suave && (plan.tipo === 'correr' || plan.intensidad === 'vigorosa')) {
    return 'Con tus respuestas de salud, por ahora solo planes suaves caminando.'
  }
  if (c?.restricciones?.includes('sin_peso') && plan.objetivos.every((o) => o === 'peso' || o === 'mantener')) {
    return 'Para ti es mejor no seguir un plan centrado en el peso.'
  }
  if (c?.restricciones?.includes('sin_fuerte') && plan.intensidad === 'vigorosa') {
    return 'Es intenso: el ACSM pide antes unos 3 meses de actividad regular moderada, o el visto bueno de tu médico.'
  }
  return null
}

const idRecomendado = (f: Filtro): IdPlan | undefined => {
  if (!f.objetivo) return undefined
  const nivel = f.nivel ?? 'principiante'
  const corriendo = f.tipo === 'correr' ? RESPALDO_CORRIENDO[f.objetivo]?.[nivel] : undefined
  return corriendo ?? RESPALDO[f.objetivo][nivel]
}

const AVISO_HUESO =
  'Si notas dolor en un punto de un hueso, para y consulta: en mujeres que corren son más frecuentes las fracturas por estrés.'

/**
 * Lista ordenada de planes que cumplen el objetivo y el tipo pedidos, con un único recomendado o ninguno.
 * Sin objetivo se toma «salud», que es lo que cubren las guías generales. El nivel no filtra: ordena y elige
 * con qué nivel se ofrece cada plan.
 */
export const sugerirPlanes = (filtro: Filtro): Sugerencias => {
  const f = { ...filtro, objetivo: filtro.objetivo ?? ('salud' as Objetivo) }
  const nivel = f.nivel ?? 'principiante'
  const candidatos = PLANES.filter(
    (p) => (!filtro.objetivo || p.objetivos.includes(f.objetivo)) && (!f.tipo || p.tipo === f.tipo),
  )
  const idRec = idRecomendado(f)
  const sugerencias = candidatos.map((plan): Sugerencia => {
    const n = nivelCercano(plan, nivel)
    const bloqueo = bloqueoDe(plan, f)
    const porque = [TEXTO_EVIDENCIA[plan.evidencia]]
    if (n !== nivel) porque.push(`No tiene nivel ${nivel}: se ofrece en nivel ${n}.`)
    if (plan.tipo === 'correr' && f.sexo === 'F') porque.push(AVISO_HUESO)
    return {
      plan,
      nivel: n,
      recomendado: false,
      porque,
      ritmos: referenciasDe(n, f.sexo),
      topeMet: topeMet(n, f.sexo, plan.tipo),
      bloqueo,
    }
  })
  const rec = sugerencias.find((s) => s.plan.id === idRec && !s.bloqueo) ?? null
  if (rec) {
    rec.recomendado = true
    rec.porque.unshift(POR_QUE_RECOMENDADO[f.objetivo])
  }
  const orden = (s: Sugerencia) =>
    (s.recomendado ? 1000 : 0) +
    (s.bloqueo ? -1000 : 0) +
    (s.plan.niveles.includes(nivel) ? 100 : 0) +
    PESO_EVIDENCIA[s.plan.evidencia] * 10 -
    NIVELES.indexOf(s.plan.niveles[0])
  sugerencias.sort((a, b) => orden(b) - orden(a))
  const bloqueado = idRec && sugerencias.find((s) => s.plan.id === idRec)?.bloqueo
  const porque = rec
    ? rec.porque[0]
    : bloqueado
      ? `El plan que respalda la evidencia no te conviene por ahora. ${bloqueado}`
      : idRec
        ? 'El plan que respalda la evidencia para tu objetivo no es de ese tipo: elige el que te guste.'
        : (SIN_RECOMENDADO[f.objetivo] ?? 'No hay un plan con evidencia para esa combinación: elige el que te guste.')
  return { sugerencias, recomendado: rec, porque }
}

/** Al terminar un plan: el siguiente nivel del mismo, o el recomendado para su primer objetivo en el nivel siguiente. */
export const planSiguiente = (
  id: IdPlan,
  nivel: NivelPlan,
  filtro: Omit<Filtro, 'objetivo' | 'nivel' | 'tipo'>,
): Sugerencia | null => {
  const plan = planDe(id)
  const siguiente = NIVELES[Math.min(NIVELES.length - 1, NIVELES.indexOf(nivel) + 1)]
  if (plan.niveles.includes(siguiente) && siguiente !== nivel) {
    const s = sugerirPlanes({ ...filtro, objetivo: plan.objetivos[0], nivel: siguiente }).sugerencias
    const mismo = s.find((x) => x.plan.id === id)
    if (mismo && !mismo.bloqueo) return { ...mismo, nivel: siguiente }
  }
  const r = sugerirPlanes({ ...filtro, objetivo: plan.objetivos[0], nivel: siguiente })
  return r.recomendado && r.recomendado.plan.id !== id ? r.recomendado : null
}

/** Las sesiones sueltas que puede hacer hoy. Sin preguntas contestadas (`cribado` null), solo las que no piden nada. */
export const sueltasPara = (perfil: PerfilDeEntreno, cribado: ResultadoCribado | null): FichaSuelta[] => {
  if (cribado && (cribado.resultado === 'consulta' || perfil.edad < 14)) return []
  if (!cribado || cribado.resultado === 'solo_suave' || soloSuave(perfil)) {
    return SUELTAS.filter((x) => !x.pide && (x.tipo === 'cortas' || x.tipo === 'suaves'))
  }
  /* Activo = contestó que lleva 3 meses moviéndose (definición del ACSM); trota = dio sus ritmos de trote. */
  const activo = !cribado.restricciones?.includes('sin_fuerte')
  const trota = activo && perfil.correPermitido && Boolean(perfil.ritmoTrotar || perfil.ritmo5k)
  const tiene = { activo, trota, cincoK: trota && !!perfil.ritmo5k }
  return SUELTAS.filter((x) => (!x.pide || tiene[x.pide]) && (perfil.edad < 65 || !x.bloques.includes('Z4')))
}
