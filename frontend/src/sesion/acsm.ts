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
