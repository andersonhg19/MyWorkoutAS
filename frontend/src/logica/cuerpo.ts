/* Peso y medidas: todo se guarda en kg y cm; la pantalla muestra lo que la persona prefiera. */
export type Unidades = 'metrico' | 'imperial'

export const KG_POR_LB = 0.45359237
export const CM_POR_PULGADA = 2.54

export const pesoA = (kg: number, u: Unidades): number => (u === 'metrico' ? kg : kg / KG_POR_LB)
export const pesoDesde = (valor: number, u: Unidades): number => (u === 'metrico' ? valor : valor * KG_POR_LB)
export const largoA = (cm: number, u: Unidades): number => (u === 'metrico' ? cm : cm / CM_POR_PULGADA)
export const largoDesde = (valor: number, u: Unidades): number => (u === 'metrico' ? valor : valor * CM_POR_PULGADA)
export const unidadPeso = (u: Unidades) => (u === 'metrico' ? 'kg' : 'lb')
export const unidadLargo = (u: Unidades) => (u === 'metrico' ? 'cm' : 'in')

/** Un decimal, y "," o "." al escribir. */
export const leerNumero = (texto: string): number | null => {
  const n = Number(texto.replace(',', '.').trim())
  return texto.trim() && Number.isFinite(n) ? n : null
}
export const uno = (n: number): string => (Math.round(n * 10) / 10).toFixed(1)

export const imc = (kg: number, alturaCm: number): number => kg / (alturaCm / 100) ** 2

/** Categorías de la OMS. Solo orientan: no miden la grasa ni el músculo. */
export type TramoImc = 'bajo' | 'normal' | 'sobrepeso' | 'obesidad1' | 'obesidad2' | 'obesidad3'
export const tramoImc = (x: number): TramoImc =>
  x < 18.5
    ? 'bajo'
    : x < 25
      ? 'normal'
      : x < 30
        ? 'sobrepeso'
        : x < 35
          ? 'obesidad1'
          : x < 40
            ? 'obesidad2'
            : 'obesidad3'

/** Peso con el que el IMC llega a 24,9: un horizonte, no una orden. */
export const pesoSano = (alturaCm: number): number => 24.9 * (alturaCm / 100) ** 2

/** Cintura / estatura: por encima de 0,5 sube el riesgo (NICE 2022). */
export const cinturaEstatura = (cinturaCm: number, alturaCm: number): number => cinturaCm / alturaCm

export const MEDIDAS = ['cuelloCm', 'pechoCm', 'brazoCm', 'cinturaCm', 'caderaCm', 'musloCm', 'pantorrillaCm'] as const
export type ClaveMedida = (typeof MEDIDAS)[number]

export interface Medida extends Partial<Record<ClaveMedida, number | null>> {
  fecha: string
  pesoKg?: number | null
}

/** La primera y la última vez que se midió cada cosa. */
export const primeraYUltima = (
  medidas: readonly Medida[],
  clave: ClaveMedida | 'pesoKg',
): { primera: number; ultima: number; desde: string } | null => {
  const con = medidas.filter((m) => typeof m[clave] === 'number')
  if (!con.length) return null
  return { primera: con[0][clave] as number, ultima: con[con.length - 1][clave] as number, desde: con[0].fecha }
}

/** Ritmo de la última racha de pesadas, kg por semana (negativo = baja). */
export const ritmoSemanal = (medidas: readonly Medida[], dias = 28): number | null => {
  const con = medidas.filter((m) => typeof m.pesoKg === 'number')
  if (con.length < 2) return null
  const ultima = con[con.length - 1]
  const fin = new Date(`${ultima.fecha}T12:00:00`).getTime()
  const desde = con.filter((m) => fin - new Date(`${m.fecha}T12:00:00`).getTime() <= dias * 86400000)
  const primera = desde[0]
  const semanas = (fin - new Date(`${primera.fecha}T12:00:00`).getTime()) / (7 * 86400000)
  if (semanas < 1) return null
  return ((ultima.pesoKg as number) - (primera.pesoKg as number)) / semanas
}
