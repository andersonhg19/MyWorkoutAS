/* Fórmulas de partida. Fallan por persona: mandan el esfuerzo percibido y los síntomas. */
import { ritmosDe } from './niveles'
import type { NivelPlan, PerfilDeEntreno, Zona } from './tipos'

/** Por debajo de esto casi nadie trota: se camina. */
export const TROTE_MIN_KMH = 6

export const imc = (pesoKg: number, alturaCm: number): number => pesoKg / (alturaCm / 100) ** 2

/** Tanaka (2001); en mujeres, Gulati (2010), que en ellas acierta mejor. */
export const fcMaxima = (edad: number, sexo?: 'M' | 'F' | 'X'): number =>
  Math.round(sexo === 'F' ? 206 - 0.88 * edad : 208 - 0.7 * edad)

export interface ZonaDePulso {
  zona: Zona
  desde: number
  /** null en la última zona: no hay techo que perseguir. */
  hasta: number | null
  esfuerzo: [number, number]
  habla: string
}

const ESFUERZO: Record<Zona, { esfuerzo: [number, number]; habla: string }> = {
  1: { esfuerzo: [2, 4], habla: 'Conversas con comodidad' },
  2: { esfuerzo: [5, 6], habla: 'Hablas, pero no cantas' },
  3: { esfuerzo: [7, 7], habla: 'Solo frases cortas' },
  4: { esfuerzo: [8, 9], habla: 'Pocas palabras' },
  5: { esfuerzo: [10, 10], habla: 'No puedes hablar' },
}
const PISOS_RESERVA = [0.4, 0.6, 0.75, 0.9]
/* Sin pulso de reposo se usa % de FC máxima: es otra escala. El corte 86 parte en dos la zona vigorosa (77–95). */
const PISOS_MAXIMA = [0.64, 0.77, 0.86, 0.96]

/** null si el pulso no sirve de guía (betabloqueantes o embarazo): entonces, esfuerzo y habla. */
export const zonasDePulso = (
  perfil: Pick<PerfilDeEntreno, 'edad' | 'betabloqueante' | 'embarazo'> & { sexo?: PerfilDeEntreno['sexo'] },
  fcReposo?: number,
): ZonaDePulso[] | null => {
  if (perfil.betabloqueante || perfil.embarazo) return null
  const max = fcMaxima(perfil.edad, perfil.sexo)
  const reposo = fcReposo !== undefined && fcReposo >= 35 && fcReposo <= 110 ? fcReposo : null
  const haciaArriba = (x: number) => Math.ceil(x - 1e-6)
  const pisos =
    reposo === null
      ? PISOS_MAXIMA.map((p) => haciaArriba(p * max))
      : PISOS_RESERVA.map((p) => haciaArriba(reposo + p * (max - reposo)))
  return ([1, 2, 3, 4, 5] as Zona[]).map((zona) => ({
    zona,
    desde: zona === 1 ? (reposo ?? haciaArriba(0.57 * max)) : pisos[zona - 2],
    hasta: zona === 5 ? null : pisos[zona - 1] - 1,
    ...ESFUERZO[zona],
  }))
}

export interface Ritmos {
  /** km/h. Caminar vivo: hablas pero no cantas. */
  caminar: number
  /** Trote en el que aún puedes hablar; null si no corre. */
  trotar: number | null
  cincoK: number | null
  /** Los que salen de una estimación y conviene medir. */
  estimados: ('caminar' | 'trotar' | 'cincoK')[]
}

/** Los ritmos de partida de la persona en un nivel (por defecto, principiante). */
export const ritmosIniciales = (perfil: PerfilDeEntreno, nivel: NivelPlan = 'principiante'): Ritmos => {
  const r = ritmosDe(perfil, nivel)
  /* Desde los 65 no se supone un trote: solo se usa si está medido. */
  const medido = Boolean(perfil.ritmoTrotar || perfil.ritmo5k)
  const corre = perfil.correPermitido && !perfil.embarazo && (perfil.edad < 65 || medido)
  return {
    caminar: r.C,
    trotar: corre ? r.T : null,
    cincoK: corre ? r.V : null,
    estimados: corre ? r.estimados : r.estimados.filter((x) => x === 'caminar'),
  }
}
