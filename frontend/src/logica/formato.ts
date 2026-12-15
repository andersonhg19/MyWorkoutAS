export const aReloj = (segundos: number): string => {
  const s = Math.max(0, Math.floor(segundos))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const dos = (n: number) => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${dos(m)}:${dos(s % 60)}` : `${m}:${dos(s % 60)}`
}
export const aKm = (metros: number): string => (metros / 1000).toFixed(2)
export const aRitmo = (kmh: number): string => (kmh < 1 ? '–' : aReloj(3600 / kmh))

/** Día de hoy en la zona del dispositivo, AAAA-MM-DD. */
export const aFecha = (d = new Date()): string => {
  const dos = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`
}

/** `AAAA-MM-DD` o un instante, como "18 mar". */
export const aDia = (fecha: string, idioma = 'es'): string =>
  new Date(fecha.length === 10 ? `${fecha}T12:00:00` : fecha).toLocaleDateString(idioma === 'en' ? 'en' : 'es-CO', {
    day: 'numeric',
    month: 'short',
  })

export const aHora = (instante: string): string => {
  const d = new Date(instante)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

/** `randomUUID` solo existe en páginas seguras; `getRandomValues`, en todas. */
export const uuid = (): string => {
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  return Array.from(b, (x) => x.toString(16).padStart(2, '0'))
    .join('')
    .replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, '$1-$2-$3-$4-$5')
}
