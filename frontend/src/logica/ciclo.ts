/* Ciclo menstrual: registrar la regla y cómo se siente, para ofrecer una sesión suave los días difíciles.
   Base: la evidencia sobre ajustar el entreno a la FASE es trivial o de certeza baja (McNulty 2020; Colenso-Semple
   2023; consenso UEFA 2025), así que aquí se ajusta por SÍNTOMAS, no por fase, y no se predice fertilidad.
   Avisos para consultar (ACOG, "Menstruation in girls and adolescents" y guía de sangrado uterino anormal; IOC
   REDs, Mountjoy 2023): sin regla 90 días o más, ciclos fuera de 21-35 días de forma repetida, o regla de más de
   7 días seguidos. */
import type { DiaDeCiclo, Sintoma } from '@servicios/casa'

export const NOMBRE_SINTOMA: Record<Sintoma, string> = {
  colicos: 'Cólicos',
  cansancio: 'Cansancio',
  dolor_cabeza: 'Dolor de cabeza',
  hinchazon: 'Hinchazón',
  dolor_espalda: 'Dolor de espalda',
  sensibilidad: 'Pechos sensibles',
  animo_bajo: 'Ánimo bajo',
  nauseas: 'Náuseas',
  sueno_malo: 'Dormí mal',
}

/** Los que suelen pedir bajar la intensidad ese día. */
const PIDEN_SUAVE: Sintoma[] = ['colicos', 'cansancio', 'dolor_cabeza', 'dolor_espalda', 'nauseas', 'sueno_malo']

const DIA_MS = 86_400_000
const aDias = (a: string, b: string) =>
  Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / DIA_MS)

/** Fechas en que empezó una regla: un día con regla cuyo día anterior no tenía (o no estaba anotado). */
export const iniciosDeRegla = (dias: readonly DiaDeCiclo[]): string[] => {
  const conRegla = new Set(dias.filter((d) => d.regla > 0).map((d) => d.fecha))
  return [...conRegla]
    .filter((f) => {
      const antes = new Date(Date.parse(`${f}T12:00:00Z`) - DIA_MS).toISOString().slice(0, 10)
      return !conRegla.has(antes)
    })
    .sort()
}

export interface Resumen {
  /** Día del ciclo hoy (1 = primer día de regla); null sin datos. */
  diaDelCiclo: number | null
  /** Largo de los ciclos completos, del más viejo al más nuevo. */
  largos: number[]
  promedio: number | null
  avisos: string[]
}

export const resumenDelCiclo = (dias: readonly DiaDeCiclo[], hoy: string): Resumen => {
  const inicios = iniciosDeRegla(dias)
  const largos = inicios.slice(1).map((f, n) => aDias(inicios[n], f))
  const ultimo = inicios.at(-1)
  const diaDelCiclo = ultimo ? aDias(ultimo, hoy) + 1 : null
  const promedio = largos.length ? Math.round(largos.reduce((a, b) => a + b, 0) / largos.length) : null
  const avisos: string[] = []
  if (diaDelCiclo !== null && diaDelCiclo > 90) {
    avisos.push('Llevas 90 días o más sin regla anotada. Si no estás embarazada, coméntalo con tu médico.')
  }
  const fuera = largos.slice(-3)
  if (fuera.length === 3 && fuera.every((l) => l < 21 || l > 35)) {
    avisos.push('Tus últimos ciclos duran menos de 21 o más de 35 días. Vale la pena consultarlo.')
  }
  const orden = [...dias].sort((a, b) => a.fecha.localeCompare(b.fecha))
  let seguidos = 0
  let maximo = 0
  orden.forEach((d, n) => {
    const pegado = n > 0 && aDias(orden[n - 1].fecha, d.fecha) === 1 && orden[n - 1].regla > 0
    seguidos = d.regla > 0 ? (pegado ? seguidos + 1 : 1) : 0
    maximo = Math.max(maximo, seguidos)
  })
  if (maximo > 7) avisos.push('Anotaste regla más de 7 días seguidos. Consúltalo con tu médico.')
  return { diaDelCiclo, largos, promedio, avisos }
}

/** Hoy conviene ofrecer algo suave: síntomas que suelen pedirlo, regla abundante o energía muy baja. */
export const pideSuave = (dia: DiaDeCiclo | undefined): boolean =>
  !!dia &&
  (dia.regla === 3 || (dia.energia !== null && dia.energia <= 2) || dia.sintomas.some((s) => PIDEN_SUAVE.includes(s)))
