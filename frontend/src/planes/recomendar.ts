import { PLANES, planDe } from './catalogo'
import type { ResultadoCribado } from './cribado'
import { soloSuave } from './cribado'
import { imc } from './fisiologia'
import type { IdPlan, Objetivo, PerfilDeEntreno } from './tipos'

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
  vo2: 'P7',
  mantener: 'P8',
}
const POR_OBJETIVO: Record<Objetivo, string> = {
  habito: 'Quieres crear el hábito: empezamos corto y fácil.',
  peso: 'Quieres cuidar tu peso: la cuesta suave suma trabajo con poco impacto.',
  resistencia: 'Quieres aguantar más: subimos los minutos poco a poco.',
  cinco_k: 'Quieres correr 5 km: vamos por etapas.',
  vo2: 'Quieres mejorar tu capacidad: los intervalos largos ayudan si ya tienes base.',
  mantener: 'Quieres mantenerte: dos sesiones cortas por semana alcanzan.',
}
const MAS_SUAVE: Record<IdPlan, IdPlan> = {
  P1: 'P1',
  P2: 'P1',
  P3: 'P2',
  P4: 'P5',
  P5: 'P1',
  P6: 'P5',
  P7: 'P6',
  P8: 'P1',
}
const MAS_SUAVE_CAMINANDO: Partial<Record<IdPlan, IdPlan>> = { P4: 'P2', P5: 'P2', P6: 'P4', P7: 'P4' }
const DUREZA: Record<IdPlan, number> = { P1: 1, P2: 2, P3: 2, P4: 2, P5: 2, P8: 2, P6: 3, P7: 4 }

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

const cumple = (id: IdPlan, d: Datos): boolean => {
  const { p, activo, pesoPermitido, trota } = d
  switch (id) {
    case 'P1':
      return true
    case 'P2':
      return pesoPermitido && p.nivel !== 'nada'
    case 'P3':
      return pesoPermitido && activo
    case 'P4':
      return activo && (p.correPermitido ? trota : p.minutosPorSesion >= 45)
    case 'P5':
      return activo && puedeTrotar(d)
    case 'P6':
      return activo && p.correPermitido && Boolean(p.ritmo5k)
    case 'P7':
      return (
        activo &&
        p.correPermitido &&
        p.nivel === 'activo' &&
        Boolean(p.ritmo5k) &&
        p.edad < 65 &&
        !p.betabloqueante &&
        p.diasPorSemana >= 3
      )
    case 'P8':
      return activo
  }
}

const elegir = (d: Datos): IdPlan => {
  let id = DESEADO[d.p.objetivo]
  while (!cumple(id, d)) id = (puedeTrotar(d) ? undefined : MAS_SUAVE_CAMINANDO[id]) ?? MAS_SUAVE[id]
  return id
}

const razonesDe = (id: IdPlan, d: Datos): string[] => {
  const { p } = d
  const plan = planDe(id)
  const razones = [POR_OBJETIVO[p.objetivo]]
  if (id !== DESEADO[p.objetivo]) razones.push(`Por ahora te conviene «${plan.nombre}»: primero, una buena base.`)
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

/** El sexo no interviene, a propósito. La persona siempre puede cambiar a uno más suave. */
export const recomendarPlan = (perfil: PerfilDeEntreno, cribado: ResultadoCribado): Recomendacion => {
  if (perfil.edad < 14) return { planId: null, razones: ['La app es para mayores de 14 años.'], alternativas: [] }
  if (cribado.resultado === 'consulta') {
    return {
      planId: null,
      razones: cribado.motivos.length ? cribado.motivos : ['Consulta con un profesional antes de empezar.'],
      alternativas: [],
    }
  }
  if (cribado.resultado === 'solo_suave' || soloSuave(perfil)) {
    const razon =
      perfil.edad < 18 ? 'Entrena con un adulto presente.' : 'Sigue lo que te indique tu profesional de salud.'
    return { planId: 'P1', razones: ['Empezamos suave: podrás hablar todo el tiempo.', razon], alternativas: [] }
  }
  const datos = datosDe(perfil, cribado)
  const planId = elegir(datos)
  const alternativas = PLANES.map((p) => p.id).filter(
    (id) => id !== planId && DUREZA[id] <= DUREZA[planId] && cumple(id, datos),
  )
  return { planId, razones: razonesDe(planId, datos), alternativas }
}
