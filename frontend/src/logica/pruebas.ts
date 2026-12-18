/* Batería de pruebas físicas caseras, cada 4 semanas: cómo vas contra ti mismo. Solo se dan normas donde están
   verificadas (cintura/altura, NICE NG246); el resto se compara con tus propias marcas. Se guarda en el perfil. */

export type IdPrueba = 'flexiones' | 'plancha' | 'silla30' | 'pared' | 'milla' | 'cintura'

export interface DefPrueba {
  id: IdPrueba
  nombre: string
  unidad: string
  /** true: más es mejor (repeticiones, segundos); false: menos es mejor (tiempo de la milla, cintura). */
  mas: boolean
  min: number
  max: number
  paso: number
  inicial: number
  como: string
  fuente: { cita: string; url: string }
}

const CSEP = {
  cita: 'CSEP-PATH 2019, prueba de flexiones (reimpresa por ACE)',
  url: 'https://www.acefitness.org/images/webcontent/assets/certification/ace-answers/forms/pt/36_Push-up_Assessment_Protocol.pdf',
}
const FORCE = {
  cita: 'CFMWS / PSP, FORCE Preparation Guide (2024): pruebas de antes y después',
  url: 'https://cfmws.ca/CFMWS/media/NationalCapitalRegion/documents/Fitness/FORCE-Preparation-Guide.pdf',
}

export const PRUEBAS: DefPrueba[] = [
  {
    id: 'flexiones',
    nombre: 'Flexiones seguidas',
    unidad: 'rep',
    mas: true,
    min: 0,
    max: 150,
    paso: 1,
    inicial: 10,
    como: 'Hasta que la técnica falle, sin pausa. Siempre la misma versión (de pies, de rodillas o inclinada): solo así se comparan.',
    fuente: CSEP,
  },
  {
    id: 'plancha',
    nombre: 'Plancha de antebrazos',
    unidad: 's',
    mas: true,
    min: 0,
    max: 600,
    paso: 5,
    inicial: 30,
    como: 'Cuerpo recto de hombros a tobillos. Para cuando la cadera cae o sube.',
    fuente: {
      cita: 'Strand SL et al. Norms for an isometric muscle endurance test. J Hum Kinet 2014;40:93-102',
      url: 'https://johk.pl/wp-content/uploads/2023/03/10.2478_hukin-2014-0011.pdf',
    },
  },
  {
    id: 'silla30',
    nombre: 'Levantarse de la silla en 30 s',
    unidad: 'rep',
    mas: true,
    min: 0,
    max: 80,
    paso: 1,
    inicial: 15,
    como: 'Silla de unos 43 cm contra la pared, brazos cruzados. Cuenta las veces que quedas de pie del todo.',
    fuente: {
      cita: 'Lein DH et al. Normative reference values for the 30-second chair stand test in adults 18-85. 2022',
      url: 'https://pubmed.ncbi.nlm.nih.gov/35949374/',
    },
  },
  {
    id: 'pared',
    nombre: 'Sentadilla en la pared',
    unidad: 's',
    mas: true,
    min: 0,
    max: 600,
    paso: 5,
    inicial: 30,
    como: 'Espalda en la pared y rodillas a 90°. Si te duele la rodilla, sáltala.',
    fuente: FORCE,
  },
  {
    id: 'milla',
    nombre: 'Milla caminando (1,6 km)',
    unidad: 'min',
    mas: false,
    min: 8,
    max: 40,
    paso: 0.5,
    inicial: 18,
    como: 'En la caminadora al 1 % de cuesta, caminando lo más rápido que puedas sin correr. Anota el tiempo.',
    fuente: {
      cita: 'Prueba de caminata de Rockport (Kline et al. 1987)',
      url: 'https://med.libretexts.org/Courses/De_Anza_College/Fit_Happens%3A_Essential_Principles_of_Fitness_Wellness_and_Health_-_Lab_Compendium/03%3A_Cardiorespiratory_Endurance/3.02%3A_One-Mile_Walk_Test_(Rockport_Walk_Test)_(Lab_32)',
    },
  },
  {
    id: 'cintura',
    nombre: 'Cintura',
    unidad: 'cm',
    mas: false,
    min: 40,
    max: 200,
    paso: 0.5,
    inicial: 90,
    como: 'A medio camino entre la última costilla y el hueso de la cadera, después de soltar el aire.',
    fuente: {
      cita: 'NICE NG246 (2025): cintura/altura para valorar la grasa central',
      url: 'https://www.nice.org.uk/guidance/NG246/chapter/identifying-and-assessing-overweight-obesity-and-central-adiposity',
    },
  },
]

export const pruebaDe = (id: IdPrueba): DefPrueba => PRUEBAS.find((p) => p.id === id)!

export interface Bateria {
  /** AAAA-MM-DD */
  fecha: string
  v: Partial<Record<IdPrueba, number>>
}

/** Cabe en el perfil de sobra: 12 baterías son casi un año a una cada 4 semanas. */
export const MAX_BATERIAS = 12
export const CADA_DIAS = 28

/** Una por día: la del mismo día se reemplaza. Más nuevas primero. Sin valores, no se anota. */
export const anotarBateria = (lista: Bateria[], b: Bateria): Bateria[] => {
  const v = Object.fromEntries(Object.entries(b.v).filter(([, x]) => typeof x === 'number' && Number.isFinite(x)))
  if (!Object.keys(v).length) return lista
  return [{ fecha: b.fecha, v }, ...lista.filter((x) => x.fecha !== b.fecha)]
    .sort((a, z) => z.fecha.localeCompare(a.fecha))
    .slice(0, MAX_BATERIAS)
}

export const quitarBateria = (lista: Bateria[], fecha: string): Bateria[] => lista.filter((x) => x.fecha !== fecha)

export interface Resumen {
  ultima?: number
  primera?: number
  mejor?: number
  /** Diferencia entre la última y la primera, con signo. */
  cambio?: number
  /** true si la última es mejor que la primera según el sentido de la prueba. */
  mejoro?: boolean
}

export const resumenPrueba = (lista: Bateria[], id: IdPrueba): Resumen => {
  const valores = lista.map((b) => b.v[id]).filter((x): x is number => typeof x === 'number')
  if (!valores.length) return {}
  const { mas } = pruebaDe(id)
  const ultima = valores[0]
  const primera = valores[valores.length - 1]
  const mejor = mas ? Math.max(...valores) : Math.min(...valores)
  if (valores.length < 2) return { ultima, primera, mejor }
  const cambio = Math.round((ultima - primera) * 10) / 10
  return { ultima, primera, mejor, cambio, mejoro: cambio !== 0 ? (mas ? cambio > 0 : cambio < 0) : undefined }
}

/** Días que faltan para la próxima batería (negativo = atrasada); null si nunca se ha hecho. */
export const diasParaLaProxima = (lista: Bateria[], hoy: string): number | null => {
  if (!lista.length) return null
  const ms = Date.parse(`${hoy}T12:00:00`) - Date.parse(`${lista[0].fecha}T12:00:00`)
  return CADA_DIAS - Math.round(ms / 86_400_000)
}

/** Cintura/altura con los cortes de NICE NG246. */
export const cinturaAltura = (cinturaCm: number, alturaCm: number) => {
  const r = Math.round((cinturaCm / alturaCm) * 100) / 100
  const nivel = r < 0.5 ? 'sano' : r < 0.6 ? 'aumentado' : 'alto'
  return { r, nivel } as const
}

/** Lee lo guardado en el perfil tolerando datos viejos o rotos. */
export const leerBaterias = (x: unknown): Bateria[] =>
  Array.isArray(x)
    ? x.filter(
        (b): b is Bateria =>
          !!b &&
          typeof b === 'object' &&
          typeof (b as Bateria).fecha === 'string' &&
          !!(b as Bateria).v &&
          typeof (b as Bateria).v === 'object',
      )
    : []
