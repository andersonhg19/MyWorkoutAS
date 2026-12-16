import { PLANES, planDe } from './catalogo'
import type { ResultadoCribado } from './cribado'
import { soloSuave } from './cribado'
import { imc } from './fisiologia'
import { FichaSuelta, SUELTAS } from './sueltas'
import type { IdPlan, Objetivo, PerfilDeEntreno, Plan } from './tipos'

export interface Recomendacion {
  /** null: no conviene entrenar hasta consultar. */
  planId: IdPlan | null
  razones: string[]
  alternativas: IdPlan[]
}

const DESEADO: Record<Objetivo, IdPlan> = {
  habito: 'P1',
  peso: 'P2',
  resistencia: 'P4',
  cinco_k: 'P6',
  diez_k: 'P18',
  vo2: 'P7',
  montana: 'P12',
  poco_tiempo: 'P16',
  mantener: 'P8',
}
const POR_OBJETIVO: Record<Objetivo, string> = {
  habito: 'Quieres crear el hábito: empezamos corto y fácil.',
  peso: 'Quieres bajar de peso: caminar en cuesta suma trabajo sin castigar las rodillas.',
  resistencia: 'Quieres aguantar más: subimos los minutos poco a poco.',
  cinco_k: 'Quieres correr 5 km: vamos por etapas.',
  diez_k: 'Quieres correr 10 km: casi todo será suave, con una sesión firme por semana.',
  montana: 'Quieres preparar una subida: sumamos cuesta poco a poco.',
  poco_tiempo: 'Tienes poco tiempo: las sesiones son de media hora o menos.',
  vo2: 'Quieres mejorar tu capacidad: los intervalos largos ayudan si ya tienes base.',
  mantener: 'Quieres mantenerte: dos sesiones cortas por semana alcanzan.',
}
/** Lo que sigue abierto con reservas de salud. */
const SUAVES = PLANES.filter((p) => p.dureza === 1).map((p) => p.id)

const EDAD_MINIMA = 14
const edadParaPeso = 20
const imcMinimo = 18.5
const imcSinTrote = 30

interface Datos {
  p: PerfilDeEntreno
  activo: boolean
  pesoPermitido: boolean
  trota: boolean
}

const datosDe = (p: PerfilDeEntreno, cribado: ResultadoCribado): Datos => {
  const restringido = (r: 'sin_fuerte' | 'sin_peso') => cribado.restricciones?.includes(r) ?? false
  return {
    p,
    activo: (p.nivel === 'regular' || p.nivel === 'activo') && !restringido('sin_fuerte'),
    pesoPermitido: p.edad >= edadParaPeso && imc(p.pesoKg, p.alturaCm) >= imcMinimo && !restringido('sin_peso'),
    trota: p.correPermitido && Boolean(p.ritmoTrotar || p.ritmo5k),
  }
}

/** Puede correr hoy o empezar a aprender. Con IMC alto o desde los 65, solo si ya trota. */
const puedeTrotar = ({ p, trota }: Datos): boolean =>
  p.correPermitido && (trota || (p.edad < 65 && imc(p.pesoKg, p.alturaCm) < imcSinTrote))

/** Lo que le falta a esta persona para un plan, dicho para ella. Vacío = puede seguirlo. */
const faltas = ({ pide }: Plan, d: Datos): string[] => {
  const { p, activo, trota } = d
  const caminara = !p.correPermitido && pide.minutosCaminando !== undefined
  const minutos = caminara ? pide.minutosCaminando : pide.minutos
  const reglas: [boolean, string][] = [
    [pide.nivel === 'poco' && p.nivel === 'nada', 'moverte un poco cada semana'],
    [!!pide.activo && !activo, 'tres meses de actividad regular'],
    [pide.nivel === 'activo' && p.nivel !== 'activo', 'entrenar bastante desde hace meses'],
    [!!pide.planDePeso && !d.pesoPermitido, 'que un plan centrado en el peso te convenga'],
    [!!pide.puedeTrotar && !puedeTrotar(d), 'querer correr, y poder empezar sin cargar de más las articulaciones'],
    [!!pide.trota && !caminara && !trota, 'trotar ya 20 minutos seguidos'],
    [!!pide.cincoK && !(p.correPermitido && p.ritmo5k), 'correr ya 5 km'],
    [minutos !== undefined && p.minutosPorSesion < minutos, `tener ${minutos} minutos por sesión`],
    [pide.dias !== undefined && p.diasPorSemana < pide.dias, `entrenar ${pide.dias} días por semana`],
    [pide.edadMenorDe !== undefined && p.edad >= pide.edadMenorDe, `tener menos de ${pide.edadMenorDe} años`],
    [!!pide.pulsoNormal && p.betabloqueante, 'no tomar medicinas que cambien el pulso'],
  ]
  return reglas.filter(([falta]) => falta).map(([, texto]) => texto)
}
const cumple = (id: IdPlan, d: Datos): boolean => faltas(planDe(id), d).length === 0

const soloLoSuave = (perfil: PerfilDeEntreno, cribado: ResultadoCribado): boolean =>
  cribado.resultado === 'solo_suave' || soloSuave(perfil)

export const requisitosQueFaltan = (id: IdPlan, perfil: PerfilDeEntreno, cribado: ResultadoCribado): string[] => {
  if (cribado.resultado === 'consulta' || perfil.edad < EDAD_MINIMA) return ['consultar primero con un profesional']
  if (soloLoSuave(perfil, cribado)) return planDe(id).dureza > 1 ? ['no tener reservas de salud'] : []
  return faltas(planDe(id), datosDe(perfil, cribado))
}

const deseado = ({ p }: Datos): IdPlan =>
  p.objetivo === 'habito' && p.edad >= 65 && p.nivel === 'nada' ? 'P10' : DESEADO[p.objetivo]

const elegir = (d: Datos): IdPlan => {
  let id = deseado(d)
  while (!cumple(id, d)) {
    const plan = planDe(id)
    id = (puedeTrotar(d) ? undefined : plan.masSuaveCaminando) ?? plan.masSuave
  }
  return id
}

const razonesDe = (id: IdPlan, d: Datos): string[] => {
  const { p } = d
  const plan = planDe(id)
  const razones = [POR_OBJETIVO[p.objetivo]]
  if (id !== deseado(d)) razones.push(`Por ahora te conviene «${plan.nombre}»: primero, una buena base.`)
  if (p.objetivo === 'peso' && !d.pesoPermitido) razones.push('Para ti es mejor no seguir un plan centrado en el peso.')
  if (!p.correPermitido) razones.push('Todo es caminando, sin trote.')
  if (p.diasPorSemana < plan.sesionesPorSemana) {
    razones.push(
      `Son ${plan.sesionesPorSemana} sesiones por semana y tienes ${p.diasPorSemana} días: el avance será más lento.`,
    )
  }
  if (plan.requiereRevision) razones.push('Es exigente: repite las preguntas de salud antes de empezar.')
  return razones
}

/** El siguiente del plan terminado, si puede seguirlo; si no, el mismo. */
const trasTerminar = (id: IdPlan, terminado: IdPlan | undefined, puede: (x: IdPlan) => boolean): IdPlan =>
  id === terminado ? (planDe(id).sigue.find(puede) ?? id) : id

/** El sexo no interviene, a propósito. La persona puede elegir cualquier otro que cumpla. `terminado`: el último plan. */
export const recomendarPlan = (
  perfil: PerfilDeEntreno,
  cribado: ResultadoCribado,
  terminado?: IdPlan,
): Recomendacion => {
  if (perfil.edad < EDAD_MINIMA)
    return { planId: null, razones: ['La app es para mayores de 14 años.'], alternativas: [] }
  if (cribado.resultado === 'consulta') {
    return {
      planId: null,
      razones: cribado.motivos.length ? cribado.motivos : ['Consulta con un profesional antes de empezar.'],
      alternativas: [],
    }
  }
  if (soloLoSuave(perfil, cribado)) {
    const razon =
      perfil.edad < 18 ? 'Entrena con un adulto presente.' : 'Sigue lo que te indique tu profesional de salud.'
    const planId = trasTerminar('P1', terminado, (id) => SUAVES.includes(id))
    return {
      planId,
      razones: ['Vamos suave: podrás hablar todo el tiempo.', razon],
      alternativas: SUAVES.filter((id) => id !== planId),
    }
  }
  const datos = datosDe(perfil, cribado)
  const primero = elegir(datos)
  const planId = trasTerminar(primero, terminado, (id) => cumple(id, datos))
  const alternativas = PLANES.map((p) => p.id).filter((id) => id !== planId && cumple(id, datos))
  const razones = razonesDe(planId, datos)
  if (planId !== primero) razones[1] = `Ya terminaste «${planDe(primero).nombre}»: este es un buen paso siguiente.`
  return { planId, razones, alternativas }
}

/** Las sesiones sueltas que puede hacer hoy. Sin preguntas contestadas (`cribado` null), solo las que no piden nada. */
export const sueltasPara = (perfil: PerfilDeEntreno, cribado: ResultadoCribado | null): FichaSuelta[] => {
  if (cribado && (cribado.resultado === 'consulta' || perfil.edad < EDAD_MINIMA)) return []
  if (!cribado || soloLoSuave(perfil, cribado)) {
    return SUELTAS.filter((x) => !x.pide && (x.tipo === 'cortas' || x.tipo === 'suaves'))
  }
  const { activo, trota } = datosDe(perfil, cribado)
  const tiene = { activo, trota: activo && trota, cincoK: activo && trota && !!perfil.ritmo5k }
  return SUELTAS.filter((x) => (!x.pide || tiene[x.pide]) && (perfil.edad < 65 || !x.bloques.includes('Z4')))
}
