/* Lo que la web habla con la cinta, para depurar desde el servidor de la casa: órdenes, respuestas y errores. */

const MAX = 400
let lineas: string[] = []
let inicio = Date.now()
/** Del canal de datos (llega varias veces por segundo) solo se guarda si cambia o cada 2 s. */
const ultimoDe = new Map<string, { hex: string; t: number }>()

export const hex = (b: Uint8Array): string => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join(' ')

export const anotarCinta = (linea: string): void => {
  const s = ((Date.now() - inicio) / 1000).toFixed(1)
  lineas.push(`${s}s ${linea}`.slice(0, 300))
  if (lineas.length > MAX) lineas = lineas.slice(-MAX)
}

/** Bytes de cada campo opcional del paquete de datos FTMS, en orden, hasta llegar al pulso (bit 8). */
const ANTES_DEL_PULSO = [2, 3, 4, 4, 1, 1, 5]
/** En una trama FitShow de estado (02 51 …), dónde va el pulso. Ver `leerEstado`. */
const PULSO_FITSHOW = 13

const tapar = (b: Uint8Array, ...donde: number[]) => b.map((x, n) => (donde.includes(n) ? 0 : x))

/**
 * El pulso es un dato de salud y la bitácora va al servidor: se tapa. En el canal del sensor, todo; en los de la cinta,
 * solo su byte (y, en FitShow, el de control, que permitiría deducirlo).
 */
export const sinPulso = (canal: string, b: Uint8Array): Uint8Array => {
  if (canal.includes('2a37')) return new Uint8Array(0)
  if (canal.includes('fff1') && b[0] === 0x02 && b[1] === 0x51 && b.length > PULSO_FITSHOW)
    return tapar(b, PULSO_FITSHOW, b.length - 2)
  if (!canal.includes('2acd') || b.length < 2 || !(b[1] & 1)) return b
  return tapar(
    b,
    ANTES_DEL_PULSO.reduce((a, n, bit) => a + (b[0] & (1 << (bit + 1)) ? n : 0), 2 + (b[0] & 1 ? 0 : 2)),
  )
}

/** Llegó algo por un canal. Repetido y seguido no se anota. */
export const anotarLlegada = (canal: string, b: Uint8Array): void => {
  const h = hex(sinPulso(canal, b))
  const antes = ultimoDe.get(canal)
  const ahora = Date.now()
  if (antes && antes.hex === h && ahora - antes.t < 2000) return
  ultimoDe.set(canal, { hex: h, t: ahora })
  anotarCinta(`<- ${canal} ${h}`)
}

/** Entrega lo anotado y lo borra. */
export const tomarBitacora = (): string[] => {
  const r = lineas
  lineas = []
  return r
}

export const reiniciarBitacora = (): void => {
  lineas = []
  ultimoDe.clear()
  inicio = Date.now()
}
