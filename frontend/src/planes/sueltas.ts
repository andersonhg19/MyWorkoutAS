/* Sesiones sueltas, en la misma notación que los planes: se ajustan al ritmo, la salud y la cinta de cada persona. */
export type TipoSuelta = 'cortas' | 'suaves' | 'cuestas' | 'ritmo' | 'correr'

export interface FichaSuelta {
  id: string
  tipo: TipoSuelta
  nombre: string
  /** Qué hay que tener para que se ofrezca. */
  pide?: 'activo' | 'trota' | 'cincoK'
  bloques: string
  url?: string
}

const c = (min: number, pct: number, incl: number, zona: number) => `${min}' ${pct}C ${incl}% Z${zona}`
const seguidos = (...pasos: string[]) => pasos.join(' + ')

export const SUELTAS: FichaSuelta[] = [
  { id: 'veinte-minutos', tipo: 'cortas', nombre: 'Veinte minutos y listo', bloques: c(10, 90, 0, 2) },
  { id: 'despejar', tipo: 'cortas', nombre: 'Despejar la cabeza', bloques: c(8, 80, 0, 1) },
  {
    id: 'cinco-vivos',
    tipo: 'cortas',
    nombre: 'Cinco minutos vivos',
    bloques: seguidos(c(3, 90, 0, 2), c(5, 100, 0, 2), c(2, 85, 0, 1)),
  },
  {
    id: 'cuesta-expres',
    tipo: 'cortas',
    nombre: 'Cuesta exprés',
    pide: 'activo',
    bloques: "5x(1' 95C 6% Z3 + 1' 60C 6% Z1)",
  },

  { id: 'recuperar', tipo: 'suaves', nombre: 'Día suave', bloques: c(20, 80, 0, 1) },
  { id: 'capitulo', tipo: 'suaves', nombre: 'Un capítulo de la serie', bloques: c(30, 90, 1, 2) },
  { id: 'colinas', tipo: 'suaves', nombre: 'Colinas suaves', bloques: "4x(4' 88C 1% Z2 + 3' 82C 3% Z2)" },
  { id: 'paseo-largo', tipo: 'suaves', nombre: 'Paseo largo', bloques: c(45, 88, 0, 2) },

  { id: 'falso-llano', tipo: 'cuestas', nombre: 'Falso llano', bloques: c(25, 85, 3, 2) },
  {
    id: 'escalera',
    tipo: 'cuestas',
    nombre: 'Escalera de cuesta',
    bloques: seguidos(c(4, 85, 2, 2), c(4, 82, 4, 2), c(4, 78, 6, 2), c(4, 72, 8, 2), c(4, 85, 1, 2)),
  },
  {
    id: 'cumbre',
    tipo: 'cuestas',
    nombre: 'Subir y volver',
    bloques: seguidos(
      c(3, 85, 2, 2),
      c(3, 82, 4, 2),
      c(3, 78, 6, 2),
      c(3, 72, 8, 2),
      c(3, 78, 6, 2),
      c(3, 82, 4, 2),
      c(3, 85, 2, 2),
    ),
  },
  {
    id: 'muros',
    tipo: 'cuestas',
    nombre: 'Seis muros',
    pide: 'activo',
    bloques: "6x(2' 80C 10% Z3 + 2' 80C 0% Z1)",
  },
  {
    id: 'doce-tres-treinta',
    tipo: 'cuestas',
    nombre: '12-3-30',
    pide: 'activo',
    bloques: c(30, 92, 12, 4),
    url: 'https://doi.org/10.70252/UBIX5911',
  },

  {
    id: 'progresivo',
    tipo: 'ritmo',
    nombre: 'De menos a más',
    bloques: seguidos(c(8, 88, 0, 2), c(8, 95, 0, 2), c(8, 102, 0, 2)),
  },
  {
    id: 'japonesa',
    tipo: 'ritmo',
    nombre: 'Caminata japonesa',
    pide: 'activo',
    bloques: "5x(3' 100C 5% Z3 + 3' 65C 0% Z1)",
    url: 'https://doi.org/10.4065/82.7.803',
  },
  {
    id: 'piramide',
    tipo: 'ritmo',
    nombre: 'Pirámide caminando',
    pide: 'activo',
    bloques: seguidos(...[1, 2, 3, 2, 1].flatMap((m) => [c(m, 108, 0, 3), c(m, 80, 0, 1)])),
  },
  {
    id: 'minuto',
    tipo: 'ritmo',
    nombre: 'Diez minutos fuertes',
    pide: 'activo',
    bloques: "10x(1' 100C 7% Z4 + 1' 60C 7% Z1)",
    url: 'https://doi.org/10.1155/2015/191595',
  },

  { id: 'trote-facil', tipo: 'correr', nombre: 'Trote fácil', pide: 'trota', bloques: "25' 95T 1% Z2" },
  {
    id: 'trote-y-paso',
    tipo: 'correr',
    nombre: 'Trotar y caminar',
    pide: 'trota',
    bloques: "6x(3' 95T 1% Z2 + 1' 90C 0% Z1)",
  },
  {
    id: 'trote-progresivo',
    tipo: 'correr',
    nombre: 'Trote de menos a más',
    pide: 'trota',
    bloques: "10' 92T 1% Z2 + 10' 98T 1% Z2 + 6' 108T 1% Z3",
  },
  {
    id: 'juego-de-ritmos',
    tipo: 'correr',
    nombre: 'Juego de ritmos',
    pide: 'cincoK',
    bloques: seguidos(...[1, 2, 3, 2, 1].map((m) => `${m}' 97V 1% Z4 + ${Math.max(1.5, m)}' 60V 0% Z1`)),
  },
  {
    id: 'firmes',
    tipo: 'correr',
    nombre: 'Tres firmes de ocho',
    pide: 'cincoK',
    bloques: "3x(8' 90V 1% Z3 + 2' 55V 0% Z1)",
  },
  {
    id: 'cuestas-corriendo',
    tipo: 'correr',
    nombre: 'Seis cuestas corriendo',
    pide: 'cincoK',
    bloques: "6x(1' 85V 5% Z4 + 2' 90C 0% Z1)",
    url: 'https://doi.org/10.1123/ijspp.8.6.639',
  },
  {
    id: 'cuatro-por-cuatro',
    tipo: 'correr',
    nombre: 'Cuatro por cuatro',
    pide: 'cincoK',
    bloques: "4x(4' 95V 1% Z4 + 3' 60V 0% Z1)",
    url: 'https://doi.org/10.1249/mss.0b013e3180304570',
  },
]
