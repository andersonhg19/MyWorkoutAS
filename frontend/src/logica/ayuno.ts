/* Ayuno intermitente: protocolos, fases orientativas y la semana.
   Evidencia (Cochrane 2026, BMJ 2025, Liu NEJM 2022): baja de peso parecido a comer menos todos los días;
   lo que adelgaza es el déficit, no el horario. Por eso la app lo trata como una herramienta más, insiste en
   proteína y fuerza (TREAT 2020 vio pérdida de músculo con 16:8) y no muestra "autofagia" ni promesas.
   Fases solo orientativas: la cetosis real suele empezar después de 18 a 36 h. */
import { aFecha } from '@logica/formato'
import type { Ayuno, Comida, HorarioAyuno, Protocolo } from '@servicios/casa'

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

/** Con lo que arranca quien aún no ha elegido: el paso intermedio. */
export const PROTOCOLO_INICIAL = '14:10' as const

export interface DiaDeAyuno {
  /** AAAA-MM-DD */
  fecha: string
  dia: number
  horas: number
  cumplido: boolean
}

/** El mes completo: cada ayuno cuenta el día en que terminó (si hubo varios, el más largo). */
export const mesDeAyunos = (historial: Ayuno[], mes: Date): { huecos: number; dias: DiaDeAyuno[] } => {
  const porDia = new Map<string, { horas: number; cumplido: boolean }>()
  for (const a of historial) {
    if (!a.fin) continue
    const f = aFecha(new Date(a.fin))
    const antes = porDia.get(f)
    porDia.set(f, {
      horas: Math.max(antes?.horas ?? 0, horasEntre(a.inicio, a.fin)),
      cumplido: (antes?.cumplido ?? false) || cumplido(a),
    })
  }
  const primero = new Date(mes.getFullYear(), mes.getMonth(), 1)
  const cuantos = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate()
  const dias = Array.from({ length: cuantos }, (_, n) => {
    const fecha = aFecha(new Date(mes.getFullYear(), mes.getMonth(), n + 1))
    return { fecha, dia: n + 1, horas: 0, cumplido: false, ...porDia.get(fecha) }
  })
  return { huecos: (primero.getDay() + 6) % 7, dias }
}

/** Días seguidos con la meta cumplida, hasta hoy o ayer: el día de hoy aún se puede cumplir y no rompe nada. */
export const rachaDeAyunos = (historial: Ayuno[], hoy = new Date()): number => {
  const buenos = new Set(historial.filter(cumplido).map((a) => aFecha(new Date(a.fin!))))
  const d = new Date(hoy)
  d.setHours(12, 0, 0, 0)
  if (!buenos.has(aFecha(d))) d.setDate(d.getDate() - 1)
  let n = 0
  for (; buenos.has(aFecha(d)); n += 1) d.setDate(d.getDate() - 1)
  return n
}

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

/* ------------------------------------------------------------------ Ventana de comida y marcas */

const HORA_MS = 3_600_000
/** Una ventana sin ayuno nuevo más allá de esto ya no es «la ventana de hoy». */
const VENTANA_VIGENTE_MS = 24 * HORA_MS
/** «Empezar desde mi última comida» solo si fue hace poco (como Simple). */
export const ULTIMA_COMIDA_MAX_MS = 8 * HORA_MS

/** Igual que el servidor (AyunoService): ver documentación/ayuno-comidas.md. */
export const CIERRA_SOLA_MS = 2 * HORA_MS
export const DURACION_SUPUESTA_MS = HORA_MS

export type EstadoAyuno =
  | { tipo: 'comiendo'; desde: number; cierraSola: number; finSupuesto: number; minutos: number }
  /** pausa: empezó solo al terminar de comer y aún no llega a la mitad de la meta; si come, no se guarda. */
  | { tipo: 'ayunando'; desde: number; meta: number; horas: number; automatico: boolean; pausaHasta: number | null }
  | { tipo: 'ventana'; desde: number; cierra: number; faltaMs: number; horas: number }
  | { tipo: 'cerrada'; cerro: number }
  | { tipo: 'libre' }

export const calorica = (c: Comida) => c.tipo !== 'sin_calorias'

/** La próxima vez (desde `desde`) que el reloj local marca HH:MM. */
export const proximaHora = (hhmm: string, desde: number): number => {
  const [h, m] = hhmm.split(':').map(Number)
  const d = new Date(desde)
  d.setHours(h, m, 0, 0)
  if (d.getTime() <= desde) d.setDate(d.getDate() + 1)
  return d.getTime()
}

/** Cuándo cierra la ventana que abrió `finAyuno`: la hora del horario si hay, si no, 24 h menos la meta. */
export const cierreVentana = (finAyuno: number, meta: number, horario?: HorarioAyuno | null): number =>
  horario ? proximaHora(horario.inicioLocal, finAyuno) : finAyuno + (24 - meta) * HORA_MS

/** La comida que se está comiendo ahora (sin «Terminé»). */
export const comidaAbierta = (comidas: Comida[] | undefined): Comida | undefined =>
  comidas?.find((c) => calorica(c) && !c.fin)

/** Hasta cuándo un ayuno automático es solo una pausa entre comidas (mitad de la meta, mínimo 1 h). */
export const pausaHasta = (a: Ayuno): number | null =>
  a.automatico ? Date.parse(a.inicio) + Math.max(1, a.metaHoras / 2) * HORA_MS : null

/** Ayunando, ventana abierta, ventana cerrada o libre (sin ayuno reciente). Nunca una pantalla vacía. */
export const estadoAyuno = (
  d: { activo: Ayuno | null; historial: Ayuno[]; horario?: HorarioAyuno | null; comidas?: Comida[] },
  ahora = Date.now(),
): EstadoAyuno => {
  const abierta = comidaAbierta(d.comidas)
  if (abierta) {
    const desde = Date.parse(abierta.momento)
    const cierraSola = desde + CIERRA_SOLA_MS
    const finSupuesto = desde + DURACION_SUPUESTA_MS
    if (ahora < cierraSola)
      return { tipo: 'comiendo', desde, cierraSola, finSupuesto, minutos: (ahora - desde) / 60_000 }
    /* Pasaron 2 h: el servidor la cierra en la próxima consulta; mientras, se ve como él la dejará. */
    const meta = d.horario?.metaHoras ?? d.historial[0]?.metaHoras ?? 16
    const inicio = new Date(finSupuesto).toISOString()
    return estadoAyuno(
      {
        ...d,
        comidas: [],
        activo: { id: '', protocolo: '16:8', metaHoras: meta, inicio, fin: null, automatico: true },
      },
      ahora,
    )
  }
  if (d.activo) {
    const desde = Date.parse(d.activo.inicio)
    const hasta = pausaHasta(d.activo)
    return {
      tipo: 'ayunando',
      desde,
      meta: d.activo.metaHoras,
      horas: horasEntre(d.activo.inicio, ahora),
      automatico: !!d.activo.automatico,
      pausaHasta: hasta !== null && ahora < hasta ? hasta : null,
    }
  }
  const ultimo = d.historial.find((a) => a.fin)
  if (!ultimo?.fin) return { tipo: 'libre' }
  const fin = Date.parse(ultimo.fin)
  if (ahora - fin > VENTANA_VIGENTE_MS) return { tipo: 'libre' }
  const meta = d.horario?.metaHoras ?? ultimo.metaHoras
  const cierra = cierreVentana(fin, meta, d.horario)
  if (ahora < cierra)
    return { tipo: 'ventana', desde: fin, cierra, faltaMs: cierra - ahora, horas: (cierra - fin) / HORA_MS }
  return { tipo: 'cerrada', cerro: cierra }
}

const mismoDia = (a: number, b: Date) => {
  const x = new Date(a)
  return x.getFullYear() === b.getFullYear() && x.getMonth() === b.getMonth() && x.getDate() === b.getDate()
}

/** Cuánto duró una comida, en minutos; null si sigue abierta o no tiene inicio marcado. */
export const minutosDeComida = (c: Comida): number | null =>
  c.fin && !c.sinInicio ? Math.round((Date.parse(c.fin) - Date.parse(c.momento)) / 60_000) : null

/** Las marcas de un día local, de la más temprana a la más tarde. */
export const comidasDelDia = (comidas: Comida[], dia = new Date()): Comida[] =>
  comidas.filter((c) => mismoDia(Date.parse(c.momento), dia)).sort((a, b) => a.momento.localeCompare(b.momento))

/** La última comida con calorías, si fue hace menos de 8 h: de ahí puede empezar el ayuno. */
export const ultimaComida = (comidas: Comida[], ahora = Date.now()): Comida | undefined =>
  comidas
    .filter(
      (c) => calorica(c) && Date.parse(c.momento) <= ahora && ahora - Date.parse(c.momento) <= ULTIMA_COMIDA_MAX_MS,
    )
    .sort((a, b) => b.momento.localeCompare(a.momento))[0]

/** Con un ayuno abierto, la primera comida con calorías anotada después de empezarlo: «¿terminamos a esa hora?». */
export const comidaDuranteAyuno = (comidas: Comida[], activo: Ayuno | null): Comida | undefined =>
  activo
    ? comidas
        .filter((c) => calorica(c) && c.momento > activo.inicio)
        .sort((a, b) => a.momento.localeCompare(b.momento))[0]
    : undefined

/** Para anotar un ayuno olvidado del día `dia`: desde la última comida del día anterior hasta la primera de ese día. */
export const sugerirOlvidado = (
  comidas: Comida[],
  dia: Date,
  meta: number,
): { inicio: number; fin: number; desdeMarcas: boolean } => {
  const ayer = new Date(dia)
  ayer.setDate(ayer.getDate() - 1)
  const antes = comidasDelDia(comidas, ayer).filter(calorica)
  const hoy = comidasDelDia(comidas, dia).filter(calorica)
  if (antes.length && hoy.length) {
    const inicio = Date.parse(antes[antes.length - 1].momento)
    const fin = Date.parse(hoy[0].momento)
    if (fin - inicio >= HORA_MS) return { inicio, fin, desdeMarcas: true }
  }
  const fin = new Date(dia)
  fin.setHours(12, 0, 0, 0)
  return { inicio: fin.getTime() - meta * HORA_MS, fin: fin.getTime(), desdeMarcas: false }
}

/** De la semana: a qué hora suele empezar y terminar de comer (promedio de la primera y última marca de cada día). */
export const ventanaPromedio = (comidas: Comida[], hoy = new Date()): { primera: number; ultima: number } | null => {
  const minutos = (ms: number) => {
    const d = new Date(ms)
    return d.getHours() * 60 + d.getMinutes()
  }
  const primeras: number[] = []
  const ultimas: number[] = []
  for (let n = 0; n < 7; n += 1) {
    const dia = new Date(hoy)
    dia.setDate(dia.getDate() - n)
    const del = comidasDelDia(comidas, dia).filter(calorica)
    if (del.length < 2) continue
    primeras.push(minutos(Date.parse(del[0].momento)))
    ultimas.push(minutos(Date.parse(del[del.length - 1].momento)))
  }
  if (!primeras.length) return null
  const media = (x: number[]) => Math.round(x.reduce((a, b) => a + b, 0) / x.length)
  return { primera: media(primeras), ultima: media(ultimas) }
}

export const aReloj = (minutosDelDia: number) =>
  `${Math.floor(minutosDelDia / 60)}:${String(minutosDelDia % 60).padStart(2, '0')}`
