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

/* El idioma elegido decide cómo se ven horas, días y miles. Lo fija la raíz al abrir y al cambiarlo. */
let local = 'es-CO'
export const usarIdioma = (idioma: string | undefined) => {
  local = idioma === 'en' ? 'en-US' : 'es-CO'
}

/** «7:30 p. m.» */
export const aHoraCorta = (instante: number | string): string =>
  new Date(instante).toLocaleTimeString(local, { hour: 'numeric', minute: '2-digit' })
/** «mié, 18 dic» */
export const aDiaCorto = (instante: number | string): string =>
  new Date(instante).toLocaleDateString(local, { weekday: 'short', day: 'numeric', month: 'short' })
/** «miércoles, 18 de diciembre» */
export const aDiaLargo = (d = new Date()): string =>
  d.toLocaleDateString(local, { weekday: 'long', day: 'numeric', month: 'long' })
/** «diciembre de 2026» */
export const aMes = (d: Date): string => d.toLocaleDateString(local, { month: 'long', year: 'numeric' })
/** «4.500» */
export const aMiles = (n: number): string => Math.round(n).toLocaleString(local)

/** `AAAA-MM-DD` o un instante, como "18 mar". */
export const aDia = (fecha: string, idioma?: string): string =>
  new Date(fecha.length === 10 ? `${fecha}T12:00:00` : fecha).toLocaleDateString(
    idioma ? (idioma === 'en' ? 'en-US' : 'es-CO') : local,
    {
      day: 'numeric',
      month: 'short',
    },
  )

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
