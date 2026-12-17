/* Ecuaciones metabólicas ACSM. v en m/min, pendiente en fracción. Estimación con varios puntos de error: en pantalla va con "≈". */
const CORRER_DESDE_KMH = 8
const TROTE_DESDE_KMH = 6

/** Entre 6 y 8 km/h se puede caminar rápido o trotar: lo decide lo que pedía el plan. */
export const vaCorriendo = (kmh: number, pideCorrer = false): boolean =>
  kmh >= (pideCorrer ? TROTE_DESDE_KMH : CORRER_DESDE_KMH)

/** Consumo de oxígeno en ml/kg/min, incluido el reposo (3,5). */
export const vo2 = (kmh: number, inclinacionPct: number, corriendo = vaCorriendo(kmh)): number => {
  if (kmh <= 0) return 3.5
  const v = (kmh * 1000) / 60
  const g = Math.max(0, inclinacionPct) / 100
  return corriendo ? 0.2 * v + 0.9 * v * g + 3.5 : 0.1 * v + 1.8 * v * g + 3.5
}

/** Kcal ACTIVAS por minuto: se descuenta lo que se gastaría en reposo. */
export const kcalActivasPorMinuto = (
  kmh: number,
  inclinacionPct: number,
  pesoKg: number,
  corriendo = vaCorriendo(kmh),
): number => ((vo2(kmh, inclinacionPct, corriendo) - 3.5) * pesoKg) / 200

/** MET = VO2 / 3,5. */
export const metDe = (kmh: number, inclinacionPct: number, corriendo = vaCorriendo(kmh)): number =>
  vo2(kmh, inclinacionPct, corriendo) / 3.5

/* Cadencia al caminar medida en cinta (Tudor-Locke et al. 2019, CADENCE-Adults 21-40, tabla 2; estatura media
   170,7 cm). Se interpola entre puntos y se corrige por estatura con √(170,7/H): semejanza dinámica, primer orden. */
const CADENCIA_CAMINAR: [number, number][] = [
  [0.8, 45],
  [1.6, 68],
  [2.4, 84],
  [3.2, 96],
  [4.0, 106],
  [4.8, 114],
  [5.6, 122],
  [6.4, 129],
  [7.2, 135],
]

const interpolar = (tabla: [number, number][], x: number): number => {
  if (x <= tabla[0][0]) return (tabla[0][1] * x) / tabla[0][0]
  for (let n = 1; n < tabla.length; n++) {
    const [x1, y1] = tabla[n]
    const [x0, y0] = tabla[n - 1]
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0)
  }
  const [xa, ya] = tabla[tabla.length - 2]
  const [xb, yb] = tabla[tabla.length - 1]
  return yb + ((yb - ya) * (x - xb)) / (xb - xa)
}

/** Pasos por minuto estimados. Correr: anclado en 172 pasos/min a 10,4 km/h (Heiderscheit 2011). Error ≈ ±10-15 %. */
export const cadenciaDe = (kmh: number, alturaCm: number, corriendo = vaCorriendo(kmh)): number => {
  if (kmh <= 0) return 0
  const base = corriendo ? Math.min(185, Math.max(150, 140 + 3 * kmh)) : interpolar(CADENCIA_CAMINAR, kmh)
  return base * Math.sqrt((corriendo ? 170 : 170.7) / Math.max(120, alturaCm))
}

/** Minuto activo: 3 MET o más (umbral de actividad moderada) o 100 pasos/min o más (≈ 3 MET, Tudor-Locke 2018). */
export const MET_ACTIVO = 3
export const CADENCIA_ACTIVA = 100
export const esActivo = (kmh: number, inclinacionPct: number, alturaCm?: number, corriendo = vaCorriendo(kmh)) =>
  metDe(kmh, inclinacionPct, corriendo) >= MET_ACTIVO ||
  (alturaCm !== undefined && cadenciaDe(kmh, alturaCm, corriendo) >= CADENCIA_ACTIVA)
