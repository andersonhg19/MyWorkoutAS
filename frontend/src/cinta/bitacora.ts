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

/** Llegó algo por un canal. Repetido y seguido no se anota. */
export const anotarLlegada = (canal: string, b: Uint8Array): void => {
  const h = hex(b)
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
