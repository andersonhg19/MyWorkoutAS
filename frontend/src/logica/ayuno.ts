/* Ayuno intermitente: protocolos, fases orientativas y la semana.
   Evidencia (Cochrane 2026, BMJ 2025, Liu NEJM 2022): baja de peso parecido a comer menos todos los días;
   lo que adelgaza es el déficit, no el horario. Por eso la app lo trata como una herramienta más, insiste en
   proteína y fuerza (TREAT 2020 vio pérdida de músculo con 16:8) y no muestra "autofagia" ni promesas.
   Fases solo orientativas: la cetosis real suele empezar después de 18 a 36 h. */
import type { Ayuno, Protocolo } from '@servicios/casa'

export interface InfoProtocolo {
  id: Protocolo
  horas: number
  nombre: string
  para: string
  /** Para quien ya tiene práctica. */
  avanzado?: boolean
}

export const PROTOCOLOS: InfoProtocolo[] = [
  { id: '12:12', horas: 12, nombre: '12:12', para: 'Para empezar: cenar temprano y desayunar normal.' },
  { id: '14:10', horas: 14, nombre: '14:10', para: 'Un paso más: dos horas más de cocina cerrada.' },
  { id: '16:8', horas: 16, nombre: '16:8', para: 'El más estudiado: comer en una ventana de 8 horas.' },
  { id: '18:6', horas: 18, nombre: '18:6', para: 'Exigente: ventana de 6 horas.', avanzado: true },
  { id: '20:4', horas: 20, nombre: '20:4', para: 'Muy exigente: ventana de 4 horas.', avanzado: true },
  { id: '23:1', horas: 23, nombre: 'Una comida', para: 'Solo para quien ya tiene experiencia.', avanzado: true },
]

export const protocoloDe = (id: Protocolo): InfoProtocolo | undefined => PROTOCOLOS.find((p) => p.id === id)

export interface Fase {
  desde: number
  nombre: string
  que: string
}

/** Orientativas: lo que suele pasar, no lo que le pasa a cada quien. */
export const FASES: Fase[] = [
  { desde: 0, nombre: 'Digiriendo', que: 'El cuerpo usa lo que comiste.' },
  { desde: 4, nombre: 'Ayuno temprano', que: 'Baja la insulina y empieza a usar reservas.' },
  { desde: 12, nombre: 'Usando más grasa', que: 'Usa más grasa como energía. Toma agua.' },
  { desde: 18, nombre: 'Ayuno largo', que: 'Solo con experiencia. Escucha a tu cuerpo.' },
]

export const faseDe = (horas: number): Fase => [...FASES].reverse().find((f) => horas >= f.desde) ?? FASES[0]

export const horasEntre = (inicio: string, fin: string | number = Date.now()): number =>
  Math.max(0, ((typeof fin === 'number' ? fin : Date.parse(fin)) - Date.parse(inicio)) / 3_600_000)

export const cumplido = (a: Ayuno): boolean => !!a.fin && horasEntre(a.inicio, a.fin) >= a.metaHoras - 0.01

/** Qué entreno conviene según las horas de ayuno (evitar intenso al final de un ayuno largo). */
export const consejoEntreno = (horas: number): string | null =>
  horas >= 24
    ? 'Llevas más de 24 h: hoy solo caminata suave.'
    : horas >= 20
      ? 'Ayuno largo: mejor un entreno suave o entrena después de comer.'
      : horas >= 16
        ? 'Para un entreno exigente, mejor después de tu primera comida.'
        : null

export const AVISO_SALUD =
  'El ayuno no es para todos. No lo hagas si estás embarazada o lactando, si tienes o tuviste un trastorno de la conducta alimentaria, o si usas insulina u otras medicinas para el azúcar sin hablar con tu médico. Esto no es un consejo médico.'

/** Lunes a domingo de la semana de `hoy`: horas del ayuno que terminó cada día (el más largo). */
export const semanaDeAyunos = (historial: Ayuno[], hoy = new Date()): { horas: number[]; cumplidos: number } => {
  const lunes = new Date(hoy)
  lunes.setHours(0, 0, 0, 0)
  lunes.setDate(lunes.getDate() - ((lunes.getDay() + 6) % 7))
  const horas = Array.from({ length: 7 }, () => 0)
  let cumplidos = 0
  for (const a of historial) {
    if (!a.fin) continue
    const fin = new Date(a.fin)
    const dia = Math.floor((fin.getTime() - lunes.getTime()) / 86_400_000)
    if (dia < 0 || dia > 6) continue
    horas[dia] = Math.max(horas[dia], horasEntre(a.inicio, a.fin))
    if (cumplido(a)) cumplidos += 1
  }
  return { horas, cumplidos }
}

export const aHorasMin = (horas: number): string => {
  const total = Math.floor(horas * 60 + 1e-6)
  const h = Math.floor(total / 60)
  const m = total % 60
  return `${h} h ${String(m).padStart(2, '0')} min`
}
