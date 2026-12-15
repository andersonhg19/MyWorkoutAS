export const aReloj = (segundos: number): string => {
  const s = Math.max(0, Math.floor(segundos))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const dos = (n: number) => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${dos(m)}:${dos(s % 60)}` : `${m}:${dos(s % 60)}`
}
export const aKm = (metros: number): string => (metros / 1000).toFixed(2)
export const aRitmo = (kmh: number): string => (kmh < 1 ? '–' : aReloj(3600 / kmh))
