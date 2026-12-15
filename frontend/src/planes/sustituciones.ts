/* Cambia un bloque por otro que sí conviene: caminar en vez de correr, o bajar de zona. */
import type { Bloque, Dosis, Referencia } from './notacion'
import type { Zona } from './tipos'

type Receta = [pct: number, ref: Referencia, incl: number]

/* Misma zona, caminando. Las recetas salen de los planes de cuesta, no de igualar el costo de correr. */
const CAMINANDO: Record<Zona, Receta> = {
  1: [75, 'C', 0],
  2: [85, 'C', 4],
  3: [90, 'C', 6],
  4: [90, 'C', 9],
  5: [90, 'C', 9],
}
const SUAVE_CORRIENDO: Partial<Record<Zona, Receta>> = { 2: [92, 'T', 1], 3: [90, 'V', 1] }

const aplicar = (b: Bloque, [pct, ref, incl]: Receta, zona: Zona): Bloque => ({ min: b.min, pct, ref, incl, zona })

/** En tramos de un minuto o menos la cuesta no cambia: se aviva el paso en plano. */
export const caminando = (b: Bloque): Bloque => {
  if (b.ref === 'C') return b
  return aplicar(b, b.min <= 1 && b.zona > 1 ? [100, 'C', 0] : CAMINANDO[b.zona], b.zona)
}

/** Si algo pasa del tope, baja esa parte y limita la cuesta de todo el grupo para no mover el motor a cada minuto. */
export const bajarAlTope = (bloques: Bloque[], tope: Zona): Bloque[] => {
  if (!bloques.some((b) => b.zona > tope)) return bloques
  const inclTope = CAMINANDO[tope][2]
  return bloques.map((b) => {
    if (b.zona <= tope) return { ...b, incl: Math.min(b.incl, inclTope) }
    const corriendo = b.ref === 'C' ? undefined : SUAVE_CORRIENDO[tope]
    if (corriendo) return aplicar(b, corriendo, tope)
    const [pct, ref, incl] = CAMINANDO[tope]
    return aplicar(b, [b.ref === 'C' ? Math.min(b.pct, pct) : pct, ref, Math.min(b.incl, incl)], tope)
  })
}

/** La prueba de 5 km dura lo que tarde la persona; quien camina hace 30 minutos a paso vivo. */
export const prueba5k = (kmh: number | null): Dosis => ({
  veces: 1,
  bloques: [
    kmh === null
      ? { min: 30, pct: 100, ref: 'C', incl: 0, zona: 2 }
      : { min: 300 / kmh, pct: 100, ref: 'V', incl: 1, zona: 4 },
  ],
  opcional: false,
  prueba5k: true,
})
