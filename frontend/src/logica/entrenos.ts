/* Sesiones de arranque, suaves a propósito. Los planes con respaldo van en contenido/planes. */
import { LIMITES_PRUDENTES, Limites } from '@cinta'
import { Entreno, Paso } from '@sesion'

/** Para dibujar un entreno antes de conectar la cinta. */
export const LIMITES_VISTA: Limites = { ...LIMITES_PRUDENTES, velMax: 25, inclMax: 15, admiteInclinacion: true }

const entreno = (id: string, name: string, steps: Paso[]): Entreno => ({
  schema: 'treadmill-workout/1',
  id,
  name,
  steps,
  source: { name: 'MyWorkoutAS', license: 'MIT' },
})

const calentar = (duration: number, hasta: number): Paso => ({
  type: 'ramp',
  duration,
  from: { speed: 2.5 },
  to: { speed: hasta },
  intent: 'calentar',
  cue: 'Empieza suave',
})
const enfriar = (duration: number, desde: number): Paso => ({
  type: 'ramp',
  duration,
  from: { speed: desde },
  to: { speed: 2.5 },
  intent: 'enfriar',
  cue: 'Baja el ritmo',
})

export const ENTRENOS: Entreno[] = [
  entreno('primera-cumbre', 'Primera cumbre', [
    calentar(120, 4),
    { type: 'steady', duration: 360, speed: 4.5, incline: 1, intent: 'caminar', cue: 'Camina cómodo' },
    enfriar(120, 4),
  ]),
  entreno('cuestas-suaves', 'Cuestas suaves', [
    calentar(180, 4.5),
    {
      type: 'repeat',
      times: 4,
      steps: [
        { type: 'steady', duration: 120, speed: 4.5, incline: 5, intent: 'caminar', cue: 'Cuesta' },
        { type: 'steady', duration: 90, speed: 4.5, incline: 1, intent: 'recuperar', cue: 'Recupera' },
      ],
    },
    enfriar(180, 4.5),
  ]),
  entreno('ritmos-caminando', 'Cambios de ritmo caminando', [
    calentar(180, 4.2),
    {
      type: 'repeat',
      times: 8,
      steps: [
        { type: 'steady', duration: 60, speed: 6, incline: 1, intent: 'caminar', cue: 'Paso rápido' },
        { type: 'steady', duration: 60, speed: 4.2, incline: 1, intent: 'recuperar', cue: 'Recupera' },
      ],
    },
    enfriar(180, 4.2),
  ]),
]
