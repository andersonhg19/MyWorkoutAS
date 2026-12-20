/* Lo que se ve del ayuno en cada momento: una sola cuenta para la pantalla y para la tarjeta de Hoy. */
import { type EstadoAyuno, aHorasMin } from './ayuno'
import type { Pose } from './chadacami'

const HORA_MS = 3_600_000
type T = (clave: string, texto: string, datos?: Record<string, string | number>) => string

export interface Punta {
  rotulo: string
  ms: number
}
export interface VistaAyuno {
  titulo: string
  cifra: string
  pie: string
  /** 0 a 1. */
  parte: number
  inicio: Punta
  fin: Punta
  pose: Pose
  /** Con qué color va el anillo: el de ayunar o el de comer. */
  tono: 'ayuno' | 'ventana'
}

/** De 10 de la noche a 6 de la mañana Chadacami duerme: ayunar dormido también cuenta. */
const esNoche = (ms: number) => {
  const h = new Date(ms).getHours()
  return h >= 22 || h < 6
}

export const poseDeAyuno = (e: EstadoAyuno, ahora: number): Pose => {
  if (e.tipo === 'comiendo' || e.tipo === 'ventana') return 'come'
  if (e.tipo === 'cerrada') return 'piensa'
  if (e.tipo === 'libre') return 'hola'
  if (e.horas >= e.meta) return 'celebra'
  if (esNoche(ahora)) return 'descansa'
  return e.meta - e.horas <= 1 ? 'anima' : 'agua'
}

/** `meta`: las horas con las que empezaría si aún no ayuna. */
export const vistaDeAyuno = (e: EstadoAyuno, meta: number, ahora: number, t: T): VistaAyuno => {
  const pose = poseDeAyuno(e, ahora)
  const empezo = t('ayuno.empezo_corto', 'Empezó')
  const termina = t('ayuno.termina_corto', 'Termina')
  if (e.tipo === 'ayunando') {
    const listo = e.horas >= e.meta
    return {
      titulo: listo ? t('ayuno.meta_si', '¡Meta cumplida!') : t('ayuno.ayunando_t', 'Ayunando'),
      cifra: aHorasMin(e.horas),
      pie: t('ayuno.de_h', 'de {h} h', { h: e.meta }),
      parte: e.horas / e.meta,
      inicio: { rotulo: empezo, ms: e.desde },
      fin: { rotulo: listo ? t('ayuno.llego', 'Meta') : termina, ms: e.desde + e.meta * HORA_MS },
      pose,
      tono: 'ayuno',
    }
  }
  if (e.tipo === 'comiendo') {
    return {
      titulo: t('ayuno.comiendo_titulo', 'Comiendo'),
      cifra: e.minutos < 60 ? `${Math.max(0, Math.round(e.minutos))} min` : aHorasMin(e.minutos / 60),
      pie: t('ayuno.comiendo', 'comiendo'),
      parte: Math.min(1, e.minutos / 60),
      inicio: { rotulo: empezo, ms: e.desde },
      fin: { rotulo: t('ayuno.sola', 'Se cierra sola'), ms: e.cierraSola },
      pose,
      tono: 'ventana',
    }
  }
  if (e.tipo === 'ventana') {
    return {
      titulo: t('ayuno.puedes_comer', 'Puedes comer'),
      cifra: aHorasMin(Math.max(0, e.cierra - ahora) / HORA_MS),
      pie: t('ayuno.para_cerrar', 'para cerrar'),
      parte: (ahora - e.desde) / (e.cierra - e.desde),
      inicio: { rotulo: t('ayuno.abrio', 'Abrió'), ms: e.desde },
      fin: { rotulo: t('ayuno.cierra', 'Cierra'), ms: e.cierra },
      pose,
      tono: 'ventana',
    }
  }
  return {
    titulo: e.tipo === 'cerrada' ? t('ayuno.hora_de', 'Hora de ayunar') : t('ayuno.listo', '¿Empezamos?'),
    cifra: `${meta} h`,
    pie: t('ayuno.tu_meta', 'tu meta'),
    parte: 0,
    inicio: { rotulo: t('ayuno.si_ahora', 'Si empiezas ya'), ms: ahora },
    fin: { rotulo: termina, ms: ahora + meta * HORA_MS },
    pose,
    tono: 'ayuno',
  }
}
