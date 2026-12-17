/* Cuestionario propio, no validado, con la lógica del cribado del ACSM (Riebe 2015). No diagnostica ni elige plan:
   solo bloquea lo que no conviene hasta consultar. */
import type { PerfilDeEntreno } from './tipos'

/** Cuánto dice moverse la persona en el formulario. Solo sirve para dar por contestada la pregunta de actividad. */
export type NivelDeclarado = 'nada' | 'poco' | 'regular' | 'activo'

export type EfectoCribado = 'rojo' | 'ambar' | 'hoy_no' | 'sin_peso' | 'base'
export type Restriccion = 'sin_peso' | 'sin_pulso' | 'sin_fuerte'

interface Pregunta {
  id: string
  texto: string
  /** Qué pasa al responder "sí"; en `base`, al responder "no". */
  efecto: EfectoCribado
  motivo: string
}

export const CRIBADO = [
  {
    id: 'pecho',
    texto: '¿Sientes presión, dolor u opresión en el pecho, en reposo o al esforzarte?',
    efecto: 'rojo',
    motivo: 'Molestia en el pecho',
  },
  {
    id: 'desmayo',
    texto: 'En el último año, ¿te desmayaste, estuviste a punto o te mareaste con el ejercicio?',
    efecto: 'rojo',
    motivo: 'Desmayo o mareo con el ejercicio',
  },
  {
    id: 'aire',
    texto: '¿Te falta el aire más de lo normal para el esfuerzo que haces, o al acostarte?',
    efecto: 'rojo',
    motivo: 'Falta de aire inusual',
  },
  {
    id: 'palpitaciones',
    texto: '¿Notas palpitaciones fuertes o irregulares, tobillos hinchados o dolor de pantorrilla al caminar?',
    efecto: 'rojo',
    motivo: 'Palpitaciones, hinchazón o dolor de pantorrilla',
  },
  {
    id: 'diagnostico',
    texto: '¿Te han diagnosticado diabetes o una enfermedad del corazón, los vasos, el pulmón o el riñón?',
    efecto: 'ambar',
    motivo: 'Tienes un diagnóstico que conviene comentar con tu médico',
  },
  {
    id: 'presion',
    texto: '¿Tienes la presión alta sin controlar, o un médico te pidió limitar el ejercicio?',
    efecto: 'rojo',
    motivo: 'Presión sin controlar o límite médico',
  },
  {
    id: 'medicina_pulso',
    texto: '¿Tomas alguna medicina que cambie el pulso, como un betabloqueante?',
    efecto: 'ambar',
    motivo: 'Tu medicina cambia el pulso: guíate por el esfuerzo',
  },
  {
    id: 'embarazo',
    texto: '¿Estás en embarazo o tuviste un bebé hace menos de 6 meses?',
    efecto: 'ambar',
    motivo: 'Embarazo o posparto',
  },
  {
    id: 'lesion',
    texto: '¿Tienes dolor articular, una lesión o una cirugía reciente que empeore al caminar?',
    efecto: 'ambar',
    motivo: 'Dolor, lesión o cirugía reciente',
  },
  {
    id: 'caidas',
    texto: '¿Te has caído en el último año o te cuesta mantener el equilibrio?',
    efecto: 'ambar',
    motivo: 'Caídas o problemas de equilibrio',
  },
  {
    id: 'fiebre',
    texto: '¿Tienes fiebre o una infección ahora?',
    efecto: 'hoy_no',
    motivo: 'Hoy descansa. Vuelve cuando no tengas fiebre ni síntomas',
  },
  {
    id: 'alimentacion',
    texto: '¿Tienes o tuviste un trastorno de la alimentación?',
    efecto: 'sin_peso',
    motivo: 'No te mostraremos peso ni calorías',
  },
  {
    id: 'activo',
    texto: 'En los últimos 3 meses, ¿te moviste a ritmo moderado 30 minutos o más, al menos 3 días por semana?',
    efecto: 'base',
    motivo: 'Primero construimos una base suave',
  },
] as const satisfies readonly Pregunta[]

export type IdPregunta = (typeof CRIBADO)[number]['id']
/** `vistoBueno`: la persona declara que un profesional le autorizó hacer ejercicio. */
export type RespuestasCribado = Partial<Record<IdPregunta | 'vistoBueno', boolean>>

export interface ResultadoCribado {
  resultado: 'ok' | 'solo_suave' | 'consulta'
  motivos: string[]
  restricciones?: Restriccion[]
}

export const evaluarCribado = (respuestas: RespuestasCribado): ResultadoCribado => {
  if (CRIBADO.some((p) => respuestas[p.id] === undefined)) {
    return { resultado: 'consulta', motivos: ['Faltan preguntas por responder'], restricciones: ['sin_fuerte'] }
  }
  const activas = CRIBADO.filter((p) => respuestas[p.id] === (p.efecto !== 'base'))
  const hay = (efecto: EfectoCribado) => activas.some((p) => p.efecto === efecto)
  const ambar = hay('ambar')
  const restricciones: Restriccion[] = []
  if (hay('sin_peso')) restricciones.push('sin_peso')
  if (respuestas.medicina_pulso || respuestas.embarazo) restricciones.push('sin_pulso')
  if (ambar || hay('rojo') || hay('hoy_no') || hay('base')) restricciones.push('sin_fuerte')
  const bloquea = hay('rojo') || hay('hoy_no') || (ambar && !respuestas.vistoBueno)
  return {
    resultado: bloquea ? 'consulta' : ambar ? 'solo_suave' : 'ok',
    motivos: activas.map((p) => p.motivo),
    restricciones,
  }
}

/** Cuando no se preguntó: lo no contestado se da por sano y la base sale de cuánto se mueve. */
export const sinPreguntas = (nivel: NivelDeclarado, antes: RespuestasCribado = {}): RespuestasCribado => ({
  ...Object.fromEntries(CRIBADO.map((q) => [q.id, false])),
  ...antes,
  activo: nivel === 'regular' || nivel === 'activo',
})

/** En embarazo y en menores de edad no se pasa de intensidad moderada. */
export const soloSuave = (perfil: Pick<PerfilDeEntreno, 'edad' | 'embarazo'>): boolean =>
  perfil.embarazo || perfil.edad < 18
