import { P1, P2, P3, P8 } from './tablasCaminar'
import { P4, P5, P6, P7 } from './tablasCorrer'
import type { IdPlan, Plan } from './tipos'

export const TABLAS: Record<IdPlan, string[][]> = { P1, P2, P3, P4, P5, P6, P7, P8 }

type Ficha = Omit<Plan, 'semanas' | 'sesionesPorSemana' | 'sesionesOpcionales' | 'ciclo'>

const FICHAS: Ficha[] = [
  {
    id: 'P1',
    nombre: 'Crear el hábito',
    paraQuien: 'Para empezar de cero, caminando.',
    descargas: [4],
    queEsperar:
      'Caminar 30 minutos seguidos con comodidad. Por sí solo no llega a los 150 minutos semanales recomendados: suma caminatas fuera de la cinta.',
    usaCarrera: false,
    nivelMinimo: 'nada',
    requiereRevision: false,
    origen: 'propio',
  },
  {
    id: 'P2',
    nombre: 'Cuestas suaves',
    paraQuien: 'Para cuidar el peso con bajo impacto, sin correr.',
    descargas: [4, 8, 12],
    queEsperar:
      'Más minutos a la semana y la misma cuesta con menos esfuerzo. El cambio en la báscula suele ser pequeño, varía mucho y depende también de la comida.',
    usaCarrera: false,
    nivelMinimo: 'poco',
    requiereRevision: false,
    origen: 'adaptado',
    url: 'https://doi.org/10.1249/MSS.0b013e3182098a6c',
  },
  {
    id: 'P3',
    nombre: 'Cuestas con cambios',
    paraQuien: 'Para quien ya se mueve y se aburre con lo continuo.',
    descargas: [4, 8, 12],
    queEsperar:
      'Mejor capacidad y más variedad. Los intervalos no hacen bajar más peso que caminar seguido: elige lo que vayas a sostener.',
    usaCarrera: false,
    nivelMinimo: 'regular',
    requiereRevision: false,
    origen: 'adaptado',
    url: 'https://doi.org/10.1111/obr.12532',
  },
  {
    id: 'P4',
    nombre: 'Más fondo',
    paraQuien: 'Para aguantar más tiempo, si ya trotas 30 minutos o caminas 45.',
    descargas: [4, 8, 10],
    queEsperar: 'Sesiones largas más cómodas y menos pulso al mismo ritmo.',
    usaCarrera: true,
    nivelMinimo: 'regular',
    requiereRevision: false,
    origen: 'propio',
  },
  {
    id: 'P5',
    nombre: 'De cero a 5 km',
    paraQuien: 'Para aprender a correr, si ya caminas 30 minutos.',
    descargas: [4, 8],
    queEsperar:
      'Trotar unos 36 minutos con dos pausas cortas. A ritmo suave queda cerca de 5 km, no siempre los completa. Repetir semanas es parte del plan.',
    usaCarrera: true,
    nivelMinimo: 'regular',
    requiereRevision: true,
    origen: 'propio',
  },
  {
    id: 'P6',
    nombre: 'Mejorar tus 5 km',
    paraQuien: 'Para quien ya corre 5 km o 35 minutos seguidos.',
    descargas: [4, 8],
    queEsperar: 'Puede ayudarte a bajar el tiempo, o a hacer el mismo con menos esfuerzo.',
    usaCarrera: true,
    nivelMinimo: 'regular',
    requiereRevision: true,
    origen: 'propio',
  },
  {
    id: 'P7',
    nombre: 'Intervalos 4×4',
    paraQuien: 'Para avanzados: seis meses de constancia y 40 minutos seguidos.',
    descargas: [4, 8],
    queEsperar: 'En promedio sube la capacidad aeróbica. Es exigente y no a todos les cambia igual.',
    usaCarrera: true,
    nivelMinimo: 'activo',
    requiereRevision: true,
    origen: 'adaptado',
    url: 'https://doi.org/10.1249/mss.0b013e3180304570',
  },
  {
    id: 'P8',
    nombre: 'Mantener con poco tiempo',
    paraQuien: 'Para conservar lo ganado después de otro plan.',
    descargas: [4],
    queEsperar: 'Conservar tu condición con dos sesiones cortas. No cubre los 150 minutos semanales recomendados.',
    usaCarrera: false,
    nivelMinimo: 'regular',
    requiereRevision: false,
    origen: 'adaptado',
    url: 'https://doi.org/10.1519/JSC.0000000000003964',
  },
]

const completar = (ficha: Ficha): Plan => {
  const tabla = TABLAS[ficha.id]
  const opcionales = (semana: string[]) => semana.filter((s) => s.startsWith('?')).length
  return {
    ...ficha,
    semanas: tabla.length,
    sesionesPorSemana: tabla[0].length - opcionales(tabla[0]),
    sesionesOpcionales: Math.max(...tabla.map(opcionales)),
    ciclo: ficha.id === 'P8',
  }
}

export const PLANES: Plan[] = FICHAS.map(completar)

export const planDe = (id: IdPlan): Plan => {
  const plan = PLANES.find((p) => p.id === id)
  if (!plan) throw new RangeError(`No existe el plan ${id}`)
  return plan
}

/** Semana dentro de la tabla: el plan de mantenimiento da la vuelta, los demás terminan. */
export const filaDe = (id: IdPlan, semana: number): number => {
  const plan = planDe(id)
  if (!Number.isInteger(semana) || semana < 1 || (!plan.ciclo && semana > plan.semanas)) {
    throw new RangeError(`El plan ${id} no tiene semana ${semana}`)
  }
  return (semana - 1) % plan.semanas
}

export const esDescarga = (id: IdPlan, semana: number): boolean => planDe(id).descargas.includes(filaDe(id, semana) + 1)
