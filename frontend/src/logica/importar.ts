/* Entrenos hechos en otras apps: QZ (.xml), Zwift (.zwo) y el formato propio (.json).
   Solo se leen números y nombres; nada del archivo se ejecuta ni se muestra como HTML. */
import { Entreno, Intencion, Paso, aplanar } from '@sesion'

import { LIMITES_VISTA } from './entrenos'

interface Nodo {
  nombre: string
  attr: Record<string, string>
  hijos: Nodo[]
  texto: string
}

const MAX_BYTES = 500_000

const limpiar = (s: string) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)]]>/g, '$1')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .trim()

/** XML sencillo, sin entidades externas: basta para estos dos formatos y no abre la puerta a nada más. */
export const leerXml = (xml: string): Nodo => {
  const raiz: Nodo = { nombre: '', attr: {}, hijos: [], texto: '' }
  const pila = [raiz]
  const limpio = xml.replace(/<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!DOCTYPE[^>]*>/gi, '')
  for (const [, cierre, nombre, resto, solo, texto] of limpio.matchAll(
    /<(\/?)([\w:-]+)((?:\s+[\w:-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>([^<]*(?:<!\[CDATA\[[\s\S]*?]]>)?)/g,
  )) {
    if (cierre) {
      if (pila.length < 2 || pila.pop()?.nombre !== nombre.toLowerCase()) throw new Error('El archivo está mal formado')
      continue
    }
    const attr: Record<string, string> = {}
    for (const [, k, a, b] of resto.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g))
      attr[k.toLowerCase()] = limpiar(a ?? b)
    const nodo: Nodo = { nombre: nombre.toLowerCase(), attr, hijos: [], texto: limpiar(texto) }
    pila[pila.length - 1].hijos.push(nodo)
    if (!solo) pila.push(nodo)
  }
  return raiz
}

const buscar = (n: Nodo, nombre: string): Nodo | undefined =>
  n.nombre === nombre ? n : n.hijos.map((h) => buscar(h, nombre)).find(Boolean)

const numero = (t: string | undefined, siFalta?: number): number => {
  const n = t === undefined || t === '' ? siFalta : Number(t.replace(',', '.'))
  if (n === undefined || !Number.isFinite(n)) throw new Error('El archivo tiene un número que no entendemos')
  return n
}

const CORRER_DESDE = 7
const intencion = (kmh: number): Intencion => (kmh >= CORRER_DESDE ? 'correr' : 'caminar')

const segundosDe = (t: string | undefined): number => {
  const partes = (t ?? '').split(':').map((x) => numero(x))
  return partes.reduce((a, x) => a * 60 + x, 0)
}

const deQz = (filas: Nodo[], antes = { v: 3, i: 0 }): Paso[] =>
  filas.flatMap((f): Paso[] => {
    if (f.nombre === 'repeat') return [{ type: 'repeat', times: numero(f.attr.times, 1), steps: deQz(f.hijos, antes) }]
    if (f.nombre !== 'row') return []
    /* QZ escribe -1 cuando esa fila no cambia el valor. */
    const v = numero(f.attr.speed, -1)
    const i = numero(f.attr.inclination, -200)
    if (v > 0) antes.v = v
    if (i > -100) antes.i = Math.max(0, i)
    return [
      {
        type: 'steady',
        duration: segundosDe(f.attr.duration),
        speed: antes.v,
        incline: antes.i,
        intent: intencion(antes.v),
      },
    ]
  })

/** En Zwift la intensidad es una fracción del ritmo umbral: se multiplica por el ritmo de 5 km de la persona. */
const deZwo = (tramos: Nodo[], umbral: number): Paso[] =>
  tramos.flatMap((t): Paso[] => {
    const a = t.attr
    const vel = (clave: string, siFalta: number) => Number((numero(a[clave], siFalta) * umbral).toFixed(1))
    const duration = numero(a.duration, 0)
    const rampa = (intent: Intencion, de: number, hasta: number): Paso => ({
      type: 'ramp',
      duration,
      from: { speed: vel('powerlow', de) },
      to: { speed: vel('powerhigh', hasta) },
      intent,
    })
    switch (t.nombre) {
      case 'warmup':
        return [rampa('calentar', 0.4, 0.7)]
      case 'cooldown':
        return [rampa('enfriar', 0.7, 0.4)]
      case 'ramp':
        return [rampa('correr', 0.6, 0.8)]
      case 'steadystate': {
        const speed = vel('power', 0.7)
        return [{ type: 'steady', duration, speed, incline: 0, intent: intencion(speed) }]
      }
      case 'freeride':
      case 'freerun':
        return [{ type: 'steady', duration, speed: vel('power', 0.6), incline: 0, intent: 'recuperar' }]
      case 'intervalst':
        return [
          {
            type: 'repeat',
            times: numero(a.repeat, 1),
            steps: [
              {
                type: 'steady',
                duration: numero(a.onduration),
                speed: vel('onpower', 1),
                incline: 0,
                intent: 'correr',
              },
              {
                type: 'steady',
                duration: numero(a.offduration),
                speed: vel('offpower', 0.5),
                incline: 0,
                intent: 'recuperar',
              },
            ],
          },
        ]
      default:
        return []
    }
  })

const armar = (nombre: string, steps: Paso[], fuente: string): Entreno => ({
  schema: 'treadmill-workout/1',
  id: `importado-${nombre
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .slice(0, 60)}`,
  name: nombre.trim().slice(0, 80) || 'Entreno importado',
  steps,
  source: { name: fuente, license: 'De quien lo importó' },
})

const leerArchivo = (archivo: string, texto: string, umbralKmh: number): Entreno => {
  const corto =
    archivo
      .replace(/\.\w+$/, '')
      .replace(/[_-]+/g, ' ')
      .trim() || 'Entreno importado'
  if (/^\s*\{/.test(texto)) {
    const e = JSON.parse(texto) as Entreno
    if (e.schema !== 'treadmill-workout/1' || !Array.isArray(e.steps)) throw new Error('Ese JSON no es un entreno')
    return armar(String(e.name ?? corto), e.steps, String(e.source?.name ?? archivo))
  }
  const xml = leerXml(texto)
  const zwo = buscar(xml, 'workout_file')
  if (zwo) {
    if (buscar(zwo, 'sporttype')?.texto.toLowerCase() === 'bike') throw new Error('Ese entreno es de bicicleta')
    return armar(buscar(zwo, 'name')?.texto || corto, deZwo(buscar(zwo, 'workout')?.hijos ?? [], umbralKmh), 'Zwift')
  }
  const filas = buscar(xml, 'rows')
  if (filas) return armar(corto, deQz(filas.hijos), 'QZ')
  throw new Error('No reconocemos ese archivo. Sirven .zwo, .xml de QZ y .json')
}

/** Lanza un error con un mensaje para la persona si el archivo no sirve. */
export const importarEntreno = (archivo: string, texto: string, umbralKmh: number): Entreno => {
  if (texto.length > MAX_BYTES) throw new Error('El archivo es demasiado grande')
  const e = leerArchivo(archivo, texto, umbralKmh)
  /* Que se pueda aplanar es la prueba de que todos sus pasos son válidos. */
  aplanar(e, LIMITES_VISTA, { velMax: 25, inclMax: 25 })
  return e
}
