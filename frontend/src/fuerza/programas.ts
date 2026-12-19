/*
 * Catálogo de programas de fuerza, como los planes de la caminadora: la persona elige uno filtrando por
 * lugar, nivel, objetivo e intensidad, y lo confirma. Cada programa dice de dónde sale (fuentes), qué tan
 * firme es la evidencia y qué parte es adaptación nuestra.
 *
 * Reglas comunes (ACSM 2026, Currier et al.): todos los grupos grandes 2 o más veces por semana, 2-3 series
 * por ejercicio, terminar con 1-3 repeticiones en reserva (RIR), máquinas, peso libre, bandas y casa sirven,
 * y la periodización no supera a una progresión simple. Fase técnica inicial con carga baja para quien
 * empieza (las primeras ganancias son sobre todo nerviosas: Moritani y deVries 1979; Sale 1988). Doble
 * progresión; con el peso del cuerpo se sube de peldaño en la escalera regresión → progresión.
 *
 * No hay programas "de mujer" ni "de hombre": la persona elige el objetivo. El sexo solo puede cambiar el
 * orden de las sugerencias (ver armar.ts), nunca ocultar programas ni cambiar cargas (Roberts 2020).
 */
import type { CargaRodilla, Implemento, Lugar, NivelPersona, Patron } from './tipos'

export type Objetivo =
  | 'cuerpo_completo'
  | 'pierna_gluteo'
  | 'tren_superior'
  | 'core'
  | 'fuerza'
  | 'quema'
  | 'calistenia'
  | 'rodilla'
  | 'preparacion'
export type Intensidad = 'suave' | 'moderada' | 'alta'
export type Evidencia = 'alta' | 'media' | 'baja'
export type Origen = 'publicado' | 'adaptado' | 'propio'
export type TipoFuente =
  'posicion_oficial' | 'metaanalisis' | 'revision' | 'ensayo' | 'guia_clinica' | 'biomecanica' | 'formato'

export interface Fuente {
  cita: string
  url: string
  tipo: TipoFuente
}

/** Papel del hueco en la sesión: decide la dosis. */
export type Rol = 'principal' | 'accesorio' | 'core'

export interface Hueco {
  /** Patrones que sirven, en orden de preferencia (el segundo es el plan B si no hay con qué hacer el primero). */
  patrones: Patron[]
  rol: Rol
  /** Lo que la persona ve: "Glúteo", "Empuje inclinado"... */
  enfasis?: string
  /** Implementos que se prefieren para este hueco si la persona los tiene (p. ej. barra en un programa de barra). */
  prefiere?: Implemento[]
  /** Tope de carga de rodilla para este hueco. */
  rodillaMax?: CargaRodilla
  /** El hueco solo aparece en estas semanas (bloques que cambian, como el de rodilla). */
  desdeSemana?: number
  hastaSemana?: number
}

export interface PlantillaSesion {
  id: 'A' | 'B' | 'C' | 'D'
  nombre: string
  huecos: Hueco[]
}

export interface DosisRol {
  series: number
  repsMin: number
  repsMax: number
  /** Repeticiones en reserva al terminar cada serie. */
  rir: number
  /** Segundos de descanso entre series. */
  descanso: number
  /** Para ejercicios por tiempo (plancha, isométricos). */
  segMin: number
  segMax: number
}

export type Dosis = Record<Rol, DosisRol>

export interface Circuito {
  /** Segundos de trabajo y de pausa por estación. */
  trabajo: number
  pausa: number
  vueltas: number
  /** Pausa entre vueltas, en segundos. */
  pausaVuelta: number
}

export interface Programa {
  id: string
  nombre: string
  resumen: string
  paraQuien: string
  lugares: Lugar[]
  niveles: NivelPersona[]
  /** El primero es el principal. */
  objetivos: Objetivo[]
  intensidad: Intensidad
  diasPorSemana: number
  /** Días mínimos con los que sigue funcionando. */
  diasMinimos: number
  semanas: number
  /** Minutos por sesión, con calentamiento. */
  minutos: [number, number]
  /** Lo que hace falta y lo que suma, por lugar. Las herramientas se eligen una vez, al empezar. */
  implementos: Partial<Record<Lugar, { minimos: Implemento[]; opcionales: Implemento[] }>>
  /** Funciona en casa sin ningún implemento. */
  soloCuerpo: boolean
  formato: 'series' | 'circuito'
  circuito?: Partial<Record<NivelPersona, Circuito>>
  sesiones: PlantillaSesion[]
  dosis: Partial<Record<NivelPersona, Dosis>>
  /** Semanas de fase técnica (carga baja, RIR 3-4) según el nivel. */
  faseTecnica: Partial<Record<NivelPersona, number>>
  /** Semanas de descarga: menos series y más reserva. */
  descargas: number[]
  /** Tope de carga de rodilla en todo el programa. */
  rodillaMax?: CargaRodilla
  progresion: { tipo: 'doble' | 'lineal_luego_doble' | 'circuito'; texto: string }
  fuentes: Fuente[]
  evidencia: Evidencia
  /** Qué está respaldado y qué no, en una o dos frases. */
  evidenciaTexto: string
  origen: Origen
  /** Qué parte es nuestra. */
  adaptacion: string
  /** Programas para seguir al terminar. */
  sigue: string[]
  avisos: string[]
}

/* ---------------------------------------------------------------- Dosis compartidas */

const d = (
  series: number,
  repsMin: number,
  repsMax: number,
  rir: number,
  descanso: number,
  segMin = 20,
  segMax = 40,
): DosisRol => ({ series, repsMin, repsMax, rir, descanso, segMin, segMax })

/** ACSM 2009/2026: novatos 1-3 series de 8-15, sin llegar al fallo. */
const PRINCIPIANTE: Dosis = {
  principal: d(2, 10, 15, 2, 90),
  accesorio: d(2, 12, 15, 2, 60),
  core: d(2, 8, 12, 2, 45, 20, 30),
}
/** ACSM 2026: 10 o más series por semana y músculo para hipertrofia; RIR 1-3. */
const INTERMEDIO: Dosis = {
  principal: d(3, 8, 12, 2, 120, 30, 45),
  accesorio: d(3, 10, 15, 1, 75, 30, 45),
  core: d(3, 10, 15, 2, 45, 30, 45),
}
const AVANZADO: Dosis = {
  principal: d(4, 6, 10, 1, 150, 40, 60),
  accesorio: d(3, 10, 15, 1, 75, 40, 60),
  core: d(3, 12, 15, 1, 45, 40, 60),
}
const HIPERTROFIA = { principiante: PRINCIPIANTE, intermedio: INTERMEDIO, avanzado: AVANZADO }

/** Fase técnica: 1-2 series de 10-15 con 3-4 en reserva y tiempo para aprender (convención, 2-4 semanas). */
export const DOSIS_TECNICA: Dosis = {
  principal: d(2, 10, 15, 3, 75, 15, 25),
  accesorio: d(1, 10, 15, 3, 60, 15, 25),
  core: d(2, 8, 10, 3, 45, 15, 25),
}

/** Descarga: unas 40 % menos series y una repetición más en reserva (convención). */
export const FACTOR_DESCARGA = 0.6

/* ---------------------------------------------------------------- Fuentes */

const F = {
  acsm2026: {
    cita: 'Currier BS, et al. Resistance training prescription for muscle function, hypertrophy, and physical performance in healthy adults: an overview of reviews. ACSM. Med Sci Sports Exerc 2026;58(4):851-872.',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12965823',
    tipo: 'posicion_oficial',
  },
  acsm2009: {
    cita: 'American College of Sports Medicine. Progression models in resistance training for healthy adults. Med Sci Sports Exerc 2009;41(3):687-708.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/19204579/',
    tipo: 'posicion_oficial',
  },
  oms2020: {
    cita: 'Bull FC, et al. World Health Organization 2020 guidelines on physical activity and sedentary behaviour. Br J Sports Med 2020;54:1451-1462.',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7719906/',
    tipo: 'posicion_oficial',
  },
  nhs: {
    cita: 'NHS. Strength and Flex exercise plan (5 semanas, 3 sesiones por semana, sin material). Solo como referencia de formato; no se usa su contenido.',
    url: 'https://www.nhs.uk/live-well/exercise/strength-and-flex-exercise-plan-how-to-videos/',
    tipo: 'formato',
  },
  moritani: {
    cita: 'Moritani T, deVries HA. Neural factors versus hypertrophy in the time course of muscle strength gain. Am J Phys Med 1979;58(3):115-130.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/453338/',
    tipo: 'ensayo',
  },
  schoenfeldVolumen: {
    cita: 'Schoenfeld BJ, Ogborn D, Krieger JW. Dose-response relationship between weekly resistance training volume and increases in muscle mass. J Sports Sci 2017;35(11):1073-1082.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/27433992/',
    tipo: 'metaanalisis',
  },
  schoenfeldFrecuencia: {
    cita: 'Schoenfeld BJ, Grgic J, Krieger J. How many times per week should a muscle be trained to maximize muscle hypertrophy? J Sports Sci 2019;37(11):1286-1295.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/30558493/',
    tipo: 'metaanalisis',
  },
  plotkin: {
    cita: 'Plotkin DL, et al. Hip thrust and back squat training elicit similar gluteus muscle hypertrophy and transfer similarly to the deadlift. Front Physiol 2023;14:1279170.',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10593473/',
    tipo: 'ensayo',
  },
  neto: {
    cita: 'Neto WK, et al. Gluteus maximus activation during common strength and hypertrophy exercises: a systematic review. J Sports Sci Med 2020;19(1):195-203.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/32132843/',
    tipo: 'biomecanica',
  },
  contreras: {
    cita: 'Contreras B, et al. A comparison of gluteus maximus, biceps femoris, and vastus lateralis EMG activity in the back squat and barbell hip thrust exercises. J Appl Biomech 2015;31(6):452-458.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/26214739/',
    tipo: 'biomecanica',
  },
  willy: {
    cita: 'Willy RW, et al. Patellofemoral pain: clinical practice guidelines. J Orthop Sports Phys Ther 2019;49(9):CPG1-CPG95.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/31475628/',
    tipo: 'guia_clinica',
  },
  crossley: {
    cita: 'Crossley KM, et al. 2016 Patellofemoral pain consensus statement from the 4th International Patellofemoral Pain Research Retreat, Manchester. Br J Sports Med 2016;50(14):844-852.',
    url: 'https://bjsm.bmj.com/content/50/14/844.long',
    tipo: 'guia_clinica',
  },
  rodillaObesidad: {
    cita: 'Revisión sistemática y metaanálisis de ejercicio en artrosis de rodilla con sobrepeso u obesidad (2022): el ejercicio reduce el dolor y mejora la función.',
    url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9518463/',
    tipo: 'metaanalisis',
  },
  lopez2021: {
    cita: 'Lopez P, et al. Resistance training load effects on muscle hypertrophy and strength gain: systematic review and network meta-analysis. Med Sci Sports Exerc 2021;53(6):1206-1216.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/33433148/',
    tipo: 'metaanalisis',
  },
  ralston: {
    cita: 'Ralston GW, et al. The effect of weekly set volume on strength gain: a meta-analysis. Sports Med 2017;47(12):2585-2601.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/28755103/',
    tipo: 'metaanalisis',
  },
  circuito: {
    cita: 'Ramos-Campo DJ, et al. Effects of resistance circuit-based training on body composition, strength and cardiorespiratory fitness: a systematic review and meta-analysis. Biology (Basel) 2021;10(5):377.',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8145598/',
    tipo: 'metaanalisis',
  },
  wewege: {
    cita: 'Wewege MA, et al. The effect of resistance training in healthy adults on body fat percentage, fat mass and visceral fat: a systematic review and meta-analysis. Sports Med 2022;52(2):287-300.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/34536199/',
    tipo: 'metaanalisis',
  },
  donnelly: {
    cita: 'Donnelly JE, et al. ACSM position stand: appropriate physical activity intervention strategies for weight loss and prevention of weight regain for adults. Med Sci Sports Exerc 2009;41(2):459-471.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/19127177/',
    tipo: 'posicion_oficial',
  },
  kotarsky: {
    cita: 'Kotarsky CJ, et al. Effect of progressive calisthenic push-up training on muscle strength and thickness. J Strength Cond Res 2018;32(3):651-659.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/29466268/',
    tipo: 'ensayo',
  },
  calatayud: {
    cita: 'Calatayud J, et al. Bench press and push-up at comparable levels of muscle activity results in similar strength gains. J Strength Cond Res 2015;29(1):246-253.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/24983847/',
    tipo: 'ensayo',
  },
  colado: {
    cita: 'Colado JC, Triplett NT. Effects of a short-term resistance program using elastic bands versus weight machines for sedentary middle-aged women. J Strength Cond Res 2008;22(5):1441-1448.',
    url: 'https://doi.org/10.1519/JSC.0b013e31817ae67a',
    tipo: 'ensayo',
  },
  lopes: {
    cita: 'Lopes JSS, et al. Effects of training with elastic resistance versus conventional resistance on muscular strength: a systematic review and meta-analysis. SAGE Open Med 2019;7:2050312119831116.',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6383082',
    tipo: 'metaanalisis',
  },
  force: {
    cita: 'CFMWS / PSP. FORCE Preparation Guide: programa de preparación física de las Fuerzas Armadas de Canadá (2024).',
    url: 'https://cfmws.ca/CFMWS/media/NationalCapitalRegion/documents/Fitness/FORCE-Preparation-Guide.pdf',
    tipo: 'formato',
  },
  adf: {
    cita: 'ADF Careers. Training for the Pre-entry Fitness Assessment: flexiones, abdominales y aguante (agosto 2025).',
    url: 'https://adfcareers.gov.au/-/media/DFR/Files/Training-for-the-PFA-Brochure.pdf',
    tipo: 'formato',
  },
  klika: {
    cita: 'Klika B, Jordan C. High-intensity circuit training using body weight: maximum results with minimal investment. ACSM Health Fit J 2013;17(3):8-13.',
    url: 'https://doi.org/10.1249/FIT.0b013e31828cb1e8',
    tipo: 'formato',
  },
  mcgill: {
    cita: 'McGill SM. Core training: evidence translating to better performance and injury prevention. Strength Cond J 2010;32(3):33-46.',
    url: 'https://doi.org/10.1519/SSC.0b013e3181df4521',
    tipo: 'revision',
  },
  westcott: {
    cita: 'Westcott WL. Resistance training is medicine: effects of strength training on health. Curr Sports Med Rep 2012;11(4):209-216.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/22777332/',
    tipo: 'revision',
  },
  roberts: {
    cita: 'Roberts BM, Nuckols G, Krieger JW. Sex differences in resistance training: a systematic review and meta-analysis. J Strength Cond Res 2020;34(5):1448-1460.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/32218059/',
    tipo: 'metaanalisis',
  },
  h2f: {
    cita: 'Department of the Army. FM 7-22 Holistic Health and Fitness (H2F), octubre 2020: cada sesión con preparación, actividad principal y recuperación.',
    url: 'https://media.defense.gov/2023/Jul/27/2003268908/-1/-1/1/H2F-FM-7-22-2020.PDF',
    tipo: 'formato',
  },
  aft: {
    cita: 'U.S. Army. Army Fitness Test (AFT) scoring scales, junio 2025: tablas de puntos, incluida la plancha.',
    url: 'https://www.army.mil/e2/downloads/rv7/aft/AFT_Scoring_Scales_250601.pdf',
    tipo: 'formato',
  },
  rcaf: {
    cita: 'Royal Canadian Air Force Exercise Plans (5BX y XBX, 1961): 5 ejercicios en unos 11 minutos al día. Fuente secundaria; no se revisó el folleto original.',
    url: 'https://en.wikipedia.org/wiki/Royal_Canadian_Air_Force_Exercise_Plans',
    tipo: 'formato',
  },
  jenkins: {
    cita: 'Jenkins EM, et al. Do stair climbing exercise "snacks" improve cardiorespiratory fitness? Appl Physiol Nutr Metab 2019;44(6):681-684.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/30649897/',
    tipo: 'ensayo',
  },
  snacks: {
    cita: 'Metaanálisis en Br J Sports Med (2025) de snacks de ejercicio en adultos inactivos: 11 ensayos y 414 personas; mejoran la capacidad aeróbica, sin efecto en la composición corporal ni en la fuerza de piernas.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/40881585/',
    tipo: 'metaanalisis',
  },
  cuerpoCompletoMujeres: {
    cita: 'Ensayo de 12 semanas en mujeres jóvenes no entrenadas: cuerpo completo 2 días por semana frente a una rutina dividida de 4 días, con resultados parecidos. BMC Sports Sci Med Rehabil 2022.',
    url: 'https://link.springer.com/article/10.1186/s13102-022-00481-7',
    tipo: 'ensayo',
  },
  sueloPelvico: {
    cita: 'Bø K, Nygaard IE. Revisión sobre ejercicio físico y suelo pélvico en mujeres. Sports Med 2020;50:471-484. El impacto alto (saltos, correr) es lo que más se asocia a escapes de orina.',
    url: 'https://link.springer.com/article/10.1007/s40279-019-01243-1',
    tipo: 'revision',
  },
  pfmt: {
    cita: 'Metaanálisis sobre entrenamiento de la musculatura del suelo pélvico en deportistas: aumenta su fuerza y reduce los escapes de orina.',
    url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11679242/',
    tipo: 'metaanalisis',
  },
  glasgow: {
    cita: 'Bin Mahfoz. Tesis doctoral, Universidad de Glasgow (2025): metaanálisis de 25 ensayos (la fuerza durante la dieta preserva músculo y función) y piloto de 12 semanas de fuerza en casa.',
    url: 'https://theses.gla.ac.uk/85383/2/2025binmahfozphd.pdf',
    tipo: 'metaanalisis',
  },
} satisfies Record<string, Fuente>

/* ---------------------------------------------------------------- Huecos frecuentes */

const h = (patrones: Patron[], rol: Rol, extra: Omit<Hueco, 'patrones' | 'rol'> = {}): Hueco => ({
  patrones,
  rol,
  ...extra,
})

const CASA_BASICA: Implemento[] = ['silla', 'colchoneta', 'banda', 'minibanda', 'mancuernas', 'kettlebell']
const GIM_TODO: Implemento[] = [
  'barra',
  'rack',
  'banco',
  'polea',
  'jalon',
  'remo_sentado',
  'prensa',
  'smith',
  'maquina_extension',
  'maquina_curl_femoral',
  'maquina_pecho',
  'maquina_hombro',
  'maquina_gemelo',
  'maquina_hip_thrust',
  'abductora',
  'aductora',
  'banco_hiperextension',
  'mancuernas',
  'kettlebell',
]

/** Lo mínimo que tiene casi cualquier gimnasio para programas con trabajo de brazo y hombro. */
const GIM_BASICO: Implemento[] = ['banco', 'mancuernas', 'polea']
const GIM_RESTO: Implemento[] = GIM_TODO.filter((i) => !GIM_BASICO.includes(i))

const DOBLE =
  'Doble progresión: cuando todas las series llegan al tope del rango con la reserva pedida y buena técnica, sube la carga y vuelve al mínimo del rango. Con el peso del cuerpo, sube al siguiente peldaño.'

/* ---------------------------------------------------------------- Catálogo */

export const PROGRAMAS: Programa[] = [
  {
    id: 'primeros-pasos',
    nombre: 'Primeros pasos: cuerpo completo',
    resumen: 'Aprende los seis movimientos básicos con poca carga y mucha guía, de 2 a 3 días por semana.',
    paraQuien: 'Para quien nunca ha entrenado fuerza o lleva mucho tiempo sin hacerlo.',
    lugares: ['casa', 'gimnasio'],
    niveles: ['principiante'],
    objetivos: ['cuerpo_completo'],
    intensidad: 'suave',
    diasPorSemana: 3,
    diasMinimos: 2,
    semanas: 6,
    minutos: [25, 40],
    implementos: {
      casa: { minimos: [], opcionales: CASA_BASICA },
      gimnasio: { minimos: [], opcionales: GIM_TODO },
    },
    soloCuerpo: true,
    formato: 'series',
    sesiones: [
      {
        id: 'A',
        nombre: 'Sesión A',
        huecos: [
          h(['sentadilla'], 'principal', { enfasis: 'Piernas' }),
          h(['empuje_h'], 'principal', { enfasis: 'Pecho' }),
          h(['bisagra', 'puente'], 'principal', { enfasis: 'Cadera' }),
          h(['traccion_h', 'traccion_v'], 'principal', { enfasis: 'Espalda' }),
          h(['puente', 'abduccion'], 'accesorio', { enfasis: 'Glúteo' }),
          h(['antiextension'], 'core'),
        ],
      },
      {
        id: 'B',
        nombre: 'Sesión B',
        huecos: [
          h(['unilateral', 'sentadilla'], 'principal', { enfasis: 'Piernas, una a una' }),
          h(['empuje_v', 'empuje_h'], 'principal', { enfasis: 'Hombros' }),
          h(['puente', 'bisagra'], 'principal', { enfasis: 'Glúteo' }),
          h(['traccion_v', 'traccion_h'], 'principal', { enfasis: 'Espalda' }),
          h(['abduccion', 'gemelo'], 'accesorio'),
          h(['antirrotacion'], 'core'),
        ],
      },
    ],
    dosis: { principiante: PRINCIPIANTE },
    faseTecnica: { principiante: 3 },
    descargas: [],
    progresion: { tipo: 'doble', texto: DOBLE },
    fuentes: [F.acsm2009, F.acsm2026, F.oms2020, F.moritani, F.nhs],
    evidencia: 'alta',
    evidenciaTexto:
      'Las dosis (2-3 días, cuerpo completo, 8-15 repeticiones, sin llegar al fallo) vienen de posiciones oficiales. La elección concreta de ejercicios es convención de entrenadores.',
    origen: 'adaptado',
    adaptacion:
      'Plantilla de novato de la ACSM organizada por patrones, con 3 semanas técnicas y ejercicios elegidos según tus herramientas. El formato de 2-3 sesiones semanales sin material se inspira en el plan del NHS, sin usar su contenido.',
    sigue: ['pierna-gluteo', 'torso-rodilla-amable', 'cuerpo-completo-intermedio', 'calistenia-escaleras'],
    avisos: [],
  },
  {
    id: 'pierna-gluteo',
    nombre: 'Pierna y glúteo (cuerpo completo)',
    resumen: 'Dos de cada tres ejercicios son de pierna y glúteo; espalda, pecho y core se mantienen.',
    paraQuien: 'Para quien quiere fortalecer y desarrollar piernas y glúteos sin dejar de lado el resto.',
    lugares: ['casa', 'gimnasio'],
    niveles: ['principiante', 'intermedio'],
    objetivos: ['pierna_gluteo', 'cuerpo_completo'],
    intensidad: 'moderada',
    diasPorSemana: 3,
    diasMinimos: 2,
    semanas: 12,
    minutos: [35, 50],
    implementos: {
      casa: { minimos: [], opcionales: [...CASA_BASICA, 'banco', 'escalon'] },
      gimnasio: { minimos: [], opcionales: GIM_TODO },
    },
    soloCuerpo: true,
    formato: 'series',
    sesiones: [
      {
        id: 'A',
        nombre: 'A · Sentadilla y puente',
        huecos: [
          h(['sentadilla'], 'principal', { enfasis: 'Cuádriceps y glúteo' }),
          h(['puente'], 'principal', { enfasis: 'Glúteo', prefiere: ['maquina_hip_thrust', 'barra', 'banco'] }),
          h(['empuje_h'], 'accesorio'),
          h(['traccion_h', 'traccion_v'], 'accesorio'),
          h(['abduccion'], 'accesorio', { enfasis: 'Glúteo medio' }),
          h(['antiextension', 'antirrotacion'], 'core'),
        ],
      },
      {
        id: 'B',
        nombre: 'B · Bisagra y zancada',
        huecos: [
          h(['bisagra'], 'principal', { enfasis: 'Glúteo e isquios' }),
          h(['unilateral'], 'principal', { enfasis: 'Una pierna cada vez' }),
          h(['traccion_v', 'traccion_h'], 'accesorio'),
          h(['empuje_v', 'empuje_h'], 'accesorio'),
          h(['puente', 'femoral'], 'accesorio', { enfasis: 'Glúteo' }),
          h(['antirrotacion'], 'core'),
        ],
      },
    ],
    dosis: { principiante: PRINCIPIANTE, intermedio: INTERMEDIO },
    faseTecnica: { principiante: 3, intermedio: 1 },
    descargas: [8],
    progresion: {
      tipo: 'doble',
      texto: `${DOBLE} En puente y hip thrust, antes de subir carga añade una pausa de 2 s arriba.`,
    },
    fuentes: [F.plotkin, F.neto, F.contreras, F.schoenfeldVolumen, F.acsm2026],
    evidencia: 'media',
    evidenciaTexto:
      'Un ensayo de 9 semanas (Plotkin 2023) muestra crecimiento de glúteo parecido con hip thrust y con sentadilla; la mezcla de rodilla y cadera por sesión es razonable. Los datos de activación (EMG) solo orientan la elección; no prueban más crecimiento.',
    origen: 'propio',
    adaptacion:
      'La rotación A/B, el reparto de unas 10-14 series semanales de pierna y glúteo y 4-6 de empuje y de tracción, y no poner trabajo directo de brazo, son decisiones nuestras basadas en esas fuentes.',
    sigue: ['torso-pierna-4', 'cuerpo-completo-intermedio'],
    avisos: [
      'La grasa no se pierde en una zona concreta: el glúteo se fortalece aquí; la grasa baja con déficit calórico.',
    ],
  },
  {
    id: 'torso-rodilla-amable',
    nombre: 'Torso y core con rodilla amable',
    resumen:
      'Tren superior y core completos, más un bloque de rodilla que empieza con isométricos y crece poco a poco.',
    paraQuien: 'Para quien quiere trabajar espalda, pecho, hombros y abdomen y tiene rodillas delicadas.',
    lugares: ['casa', 'gimnasio'],
    niveles: ['principiante', 'intermedio'],
    objetivos: ['rodilla', 'tren_superior', 'core'],
    intensidad: 'moderada',
    diasPorSemana: 3,
    diasMinimos: 2,
    semanas: 12,
    minutos: [35, 50],
    implementos: {
      casa: { minimos: ['banda'], opcionales: [...CASA_BASICA, 'banco', 'rueda', 'barra_dominadas'] },
      gimnasio: { minimos: [], opcionales: GIM_TODO },
    },
    soloCuerpo: false,
    formato: 'series',
    rodillaMax: 'media',
    sesiones: [
      {
        id: 'A',
        nombre: 'A · Empuje y tracción',
        huecos: [
          h(['empuje_h'], 'principal'),
          h(['traccion_h'], 'principal'),
          h(['empuje_v'], 'principal'),
          h(['traccion_v', 'traccion_h'], 'principal'),
          h(['puente', 'bisagra'], 'principal', { enfasis: 'Cadera sin cargar la rodilla', rodillaMax: 'baja' }),
          h(['cuadriceps'], 'accesorio', { enfasis: 'Rodilla: isométricos', hastaSemana: 4 }),
          h(['sentadilla', 'unilateral', 'cuadriceps'], 'accesorio', {
            enfasis: 'Rodilla: rango corto',
            desdeSemana: 5,
            rodillaMax: 'media',
          }),
          h(['antiextension'], 'core'),
        ],
      },
      {
        id: 'B',
        nombre: 'B · Tracción, hombro y core',
        huecos: [
          h(['traccion_v', 'traccion_h'], 'principal'),
          h(['empuje_h'], 'principal', { enfasis: 'Empuje inclinado' }),
          h(['traccion_h'], 'accesorio', { enfasis: 'Remo a una mano' }),
          h(['hombro', 'traccion_h'], 'accesorio'),
          h(['cuadriceps'], 'accesorio', { enfasis: 'Rodilla: isométricos', hastaSemana: 4 }),
          h(['sentadilla', 'unilateral', 'cuadriceps'], 'accesorio', {
            enfasis: 'Rodilla: rango corto',
            desdeSemana: 5,
            rodillaMax: 'media',
          }),
          h(['antirrotacion'], 'core'),
        ],
      },
    ],
    dosis: { principiante: PRINCIPIANTE, intermedio: INTERMEDIO },
    faseTecnica: { principiante: 2, intermedio: 1 },
    descargas: [8],
    progresion: {
      tipo: 'doble',
      texto: `${DOBLE} En la rodilla solo se progresa si el dolor queda en 3-5 de 10 o menos y vuelve a lo normal en 24 h.`,
    },
    fuentes: [F.willy, F.crossley, F.rodillaObesidad, F.acsm2026],
    evidencia: 'alta',
    evidenciaTexto:
      'Las guías de dolor de rodilla recomiendan fortalecer cadera y rodilla con progresión, no dejar de entrenar la pierna. El reparto de torso es convención.',
    origen: 'adaptado',
    adaptacion:
      'Las fases del bloque de rodilla (isométricos 4 semanas, luego rango corto) y el reparto torso + cadera son nuestros, siguiendo las guías clínicas.',
    sigue: ['cuerpo-completo-intermedio', 'tren-superior'],
    avisos: [
      'La app no diagnostica: si la rodilla se bloquea, falla, se hincha o duele de noche, consulta con fisioterapia.',
      'Regla de dolor: hasta 3-5 de 10 durante el ejercicio vale si al día siguiente vuelve a lo normal; si no, baja de peldaño.',
    ],
  },
  {
    id: 'cuerpo-completo-intermedio',
    nombre: 'Cuerpo completo intermedio (A/B/C)',
    resumen: 'Tres sesiones distintas por semana, cada músculo dos o más veces, con 10-15 series semanales.',
    paraQuien: 'Para quien ya entrena de forma regular desde hace 3-6 meses y domina la técnica.',
    lugares: ['casa', 'gimnasio'],
    niveles: ['intermedio', 'avanzado'],
    objetivos: ['cuerpo_completo', 'fuerza'],
    intensidad: 'moderada',
    diasPorSemana: 3,
    diasMinimos: 3,
    semanas: 12,
    minutos: [45, 60],
    implementos: {
      casa: { minimos: ['mancuernas', 'banco'], opcionales: ['banda', 'kettlebell', 'barra_dominadas', 'minibanda'] },
      gimnasio: { minimos: GIM_BASICO, opcionales: GIM_RESTO },
    },
    soloCuerpo: false,
    formato: 'series',
    sesiones: [
      {
        id: 'A',
        nombre: 'A',
        huecos: [
          h(['sentadilla'], 'principal'),
          h(['empuje_h'], 'principal'),
          h(['traccion_h'], 'principal'),
          h(['bisagra', 'puente'], 'accesorio'),
          h(['empuje_v'], 'accesorio'),
          h(['biceps', 'triceps'], 'accesorio'),
          h(['antiextension'], 'core'),
        ],
      },
      {
        id: 'B',
        nombre: 'B',
        huecos: [
          h(['bisagra'], 'principal'),
          h(['empuje_v'], 'principal'),
          h(['traccion_v', 'traccion_h'], 'principal'),
          h(['unilateral'], 'accesorio'),
          h(['empuje_h'], 'accesorio'),
          h(['puente'], 'accesorio'),
          h(['antirrotacion'], 'core'),
        ],
      },
      {
        id: 'C',
        nombre: 'C',
        huecos: [
          h(['unilateral', 'sentadilla'], 'principal'),
          h(['traccion_v', 'traccion_h'], 'principal'),
          h(['empuje_h'], 'principal'),
          h(['puente'], 'accesorio'),
          h(['hombro'], 'accesorio'),
          h(['femoral', 'gemelo'], 'accesorio'),
          h(['flexion_tronco'], 'core'),
        ],
      },
    ],
    dosis: { intermedio: INTERMEDIO, avanzado: AVANZADO },
    faseTecnica: { intermedio: 1 },
    descargas: [7],
    progresion: { tipo: 'doble', texto: DOBLE },
    fuentes: [F.acsm2009, F.acsm2026, F.schoenfeldVolumen, F.schoenfeldFrecuencia],
    evidencia: 'alta',
    evidenciaTexto:
      'Volumen de 10 o más series por músculo y semana, y frecuencia libre si se iguala el volumen: revisiones y metaanálisis. La división concreta es convención.',
    origen: 'propio',
    adaptacion: 'La plantilla A/B/C y la descarga en la semana 7 son nuestras.',
    sigue: ['torso-pierna-4', 'fuerza-barra'],
    avisos: [],
  },
  {
    id: 'torso-pierna-4',
    nombre: 'Torso / pierna, 4 días',
    resumen: 'Dos días de torso y dos de pierna por semana: más volumen sin sesiones eternas.',
    paraQuien: 'Para quien entrena con regularidad y puede dedicar cuatro días.',
    lugares: ['gimnasio', 'casa'],
    niveles: ['intermedio', 'avanzado'],
    objetivos: ['cuerpo_completo', 'fuerza', 'tren_superior', 'pierna_gluteo'],
    intensidad: 'alta',
    diasPorSemana: 4,
    diasMinimos: 4,
    semanas: 12,
    minutos: [50, 70],
    implementos: {
      casa: {
        minimos: ['mancuernas', 'banco'],
        opcionales: ['banda', 'kettlebell', 'barra_dominadas', 'minibanda', 'escalon'],
      },
      gimnasio: { minimos: GIM_BASICO, opcionales: GIM_RESTO },
    },
    soloCuerpo: false,
    formato: 'series',
    sesiones: [
      {
        id: 'A',
        nombre: 'Torso 1',
        huecos: [
          h(['empuje_h'], 'principal'),
          h(['traccion_h'], 'principal'),
          h(['empuje_v'], 'principal'),
          h(['traccion_v', 'traccion_h'], 'principal'),
          h(['hombro'], 'accesorio'),
          h(['biceps'], 'accesorio'),
          h(['triceps'], 'accesorio'),
        ],
      },
      {
        id: 'B',
        nombre: 'Pierna 1',
        huecos: [
          h(['sentadilla'], 'principal'),
          h(['bisagra'], 'principal'),
          h(['unilateral'], 'accesorio'),
          h(['femoral', 'bisagra'], 'accesorio'),
          h(['gemelo'], 'accesorio'),
          h(['antiextension'], 'core'),
        ],
      },
      {
        id: 'C',
        nombre: 'Torso 2',
        huecos: [
          h(['traccion_v', 'traccion_h'], 'principal'),
          h(['empuje_h'], 'principal', { enfasis: 'Inclinado' }),
          h(['traccion_h'], 'principal'),
          h(['empuje_v', 'empuje_h'], 'accesorio'),
          h(['hombro'], 'accesorio'),
          h(['triceps'], 'accesorio'),
          h(['biceps'], 'accesorio'),
        ],
      },
      {
        id: 'D',
        nombre: 'Pierna 2',
        huecos: [
          h(['bisagra', 'puente'], 'principal'),
          h(['puente'], 'principal'),
          h(['sentadilla', 'unilateral'], 'accesorio'),
          h(['abduccion', 'aduccion'], 'accesorio'),
          h(['cuadriceps', 'gemelo'], 'accesorio'),
          h(['antirrotacion'], 'core'),
        ],
      },
    ],
    dosis: { intermedio: INTERMEDIO, avanzado: AVANZADO },
    faseTecnica: { intermedio: 1 },
    descargas: [7],
    progresion: { tipo: 'doble', texto: DOBLE },
    fuentes: [F.acsm2009, F.acsm2026, F.schoenfeldFrecuencia, F.schoenfeldVolumen],
    evidencia: 'media',
    evidenciaTexto:
      'La ACSM propone 3-4 días para intermedios; la frecuencia de 2 por músculo y el volumen son de metaanálisis. La división torso/pierna es convención.',
    origen: 'propio',
    adaptacion: 'Las cuatro plantillas y su contenido son nuestros.',
    sigue: ['empuje-traccion-pierna'],
    avisos: [],
  },
  {
    id: 'fuerza-barra',
    nombre: 'Fuerza general con barra',
    resumen: 'Sentadilla, press, remo y peso muerto con barra, pocas repeticiones y descansos largos.',
    paraQuien: 'Para quien quiere ser más fuerte en los básicos y tiene un gimnasio con barra y rack.',
    lugares: ['gimnasio'],
    niveles: ['principiante', 'intermedio', 'avanzado'],
    objetivos: ['fuerza'],
    intensidad: 'alta',
    diasPorSemana: 3,
    diasMinimos: 2,
    semanas: 12,
    minutos: [45, 70],
    implementos: { gimnasio: { minimos: ['barra', 'rack', 'banco'], opcionales: ['jalon', 'polea', 'mancuernas'] } },
    soloCuerpo: false,
    formato: 'series',
    sesiones: [
      {
        id: 'A',
        nombre: 'A · Sentadilla, banca y remo',
        huecos: [
          h(['sentadilla'], 'principal', { prefiere: ['barra'] }),
          h(['empuje_h'], 'principal', { prefiere: ['barra'] }),
          h(['traccion_h'], 'principal', { prefiere: ['barra'] }),
          h(['antiextension'], 'core'),
        ],
      },
      {
        id: 'B',
        nombre: 'B · Sentadilla, press y peso muerto',
        huecos: [
          h(['sentadilla'], 'principal', { prefiere: ['barra'] }),
          h(['empuje_v'], 'principal', { prefiere: ['barra'] }),
          h(['bisagra'], 'principal', { prefiere: ['barra'] }),
          h(['traccion_v', 'traccion_h'], 'accesorio'),
        ],
      },
    ],
    dosis: {
      principiante: { ...PRINCIPIANTE, principal: d(3, 5, 8, 2, 150) },
      intermedio: { ...INTERMEDIO, principal: d(3, 4, 6, 2, 180) },
      avanzado: { ...AVANZADO, principal: d(4, 3, 5, 2, 180) },
    },
    faseTecnica: { principiante: 3, intermedio: 1 },
    descargas: [6, 12],
    progresion: {
      tipo: 'lineal_luego_doble',
      texto:
        'Mientras salgan todas las repeticiones, sube cada sesión: +2,5 kg en press y remo, +5 kg en sentadilla y peso muerto. Cuando dos sesiones seguidas no salgan, pasa a doble progresión.',
    },
    fuentes: [F.acsm2026, F.lopez2021, F.ralston, F.acsm2009],
    evidencia: 'alta',
    evidenciaTexto:
      'Las cargas altas (80 % del máximo o más) mejoran más la fuerza máxima que las ligeras; 2-3 series bastan. La progresión lineal es práctica extendida, no un resultado de ensayo.',
    origen: 'adaptado',
    adaptacion:
      'Progresión lineal genérica de novato con barra, sin usar nombres ni textos de programas comerciales. La alternancia A/B y las descargas son nuestras.',
    sigue: ['torso-pierna-4', 'empuje-traccion-pierna'],
    avisos: ['Usa siempre los seguros del rack y pide ayuda para series pesadas de banca.'],
  },
  {
    id: 'circuito-quema',
    nombre: 'Circuito de fuerza para bajar de peso',
    resumen: 'Estaciones de 30-40 s sin saltos, una detrás de otra: fuerza y gasto en poco tiempo.',
    paraQuien: 'Para quien quiere sumar gasto a la caminadora y ya aprendió la técnica básica.',
    lugares: ['casa', 'gimnasio'],
    niveles: ['principiante', 'intermedio'],
    objetivos: ['quema', 'cuerpo_completo'],
    intensidad: 'moderada',
    diasPorSemana: 3,
    diasMinimos: 2,
    semanas: 8,
    minutos: [25, 35],
    implementos: {
      casa: { minimos: [], opcionales: CASA_BASICA },
      gimnasio: { minimos: [], opcionales: GIM_TODO },
    },
    soloCuerpo: true,
    formato: 'circuito',
    circuito: {
      principiante: { trabajo: 30, pausa: 30, vueltas: 2, pausaVuelta: 120 },
      intermedio: { trabajo: 40, pausa: 20, vueltas: 3, pausaVuelta: 120 },
    },
    rodillaMax: 'media',
    sesiones: [
      {
        id: 'A',
        nombre: 'Circuito A',
        huecos: [
          h(['sentadilla'], 'principal'),
          h(['empuje_h'], 'principal'),
          h(['bisagra', 'puente'], 'principal'),
          h(['traccion_h', 'traccion_v'], 'principal'),
          h(['unilateral', 'sentadilla'], 'accesorio'),
          h(['antiextension'], 'core'),
          h(['antirrotacion'], 'core'),
        ],
      },
      {
        id: 'B',
        nombre: 'Circuito B',
        huecos: [
          h(['puente'], 'principal'),
          h(['empuje_v', 'empuje_h'], 'principal'),
          h(['sentadilla'], 'principal'),
          h(['traccion_v', 'traccion_h'], 'principal'),
          h(['abduccion'], 'accesorio'),
          h(['flexion_tronco', 'antiextension'], 'core'),
        ],
      },
    ],
    dosis: { principiante: PRINCIPIANTE, intermedio: INTERMEDIO },
    faseTecnica: { principiante: 2 },
    descargas: [],
    progresion: {
      tipo: 'circuito',
      texto:
        'Primero suma una vuelta; luego más trabajo y menos pausa; por último, el siguiente peldaño de cada ejercicio. La técnica va antes que la velocidad.',
    },
    fuentes: [F.circuito, F.wewege, F.donnelly],
    evidencia: 'alta',
    evidenciaTexto:
      'Los circuitos de fuerza reducen grasa y mejoran fuerza y capacidad aeróbica (metaanálisis). La báscula la mueve sobre todo el déficit calórico; la fuerza ayuda a que lo que se pierda sea grasa y no músculo.',
    origen: 'propio',
    adaptacion: 'El formato concreto (estaciones, tiempos y vueltas por nivel) y la exclusión de saltos son nuestros.',
    sigue: ['pierna-gluteo', 'cuerpo-completo-intermedio'],
    avisos: ['Sin saltos: cuida las articulaciones. Si te falta el aire para hablar, alarga la pausa.'],
  },
  {
    id: 'calistenia-escaleras',
    nombre: 'Calistenia en escaleras: flexiones, dominadas y velita',
    resumen: 'Peso del cuerpo con escaleras: de la flexión en la pared a la flexión completa y de la velita a la vela.',
    paraQuien: 'Para quien quiere lograr habilidades con su cuerpo, empiece donde empiece.',
    lugares: ['casa'],
    niveles: ['principiante', 'intermedio', 'avanzado'],
    objetivos: ['calistenia', 'tren_superior', 'core'],
    intensidad: 'moderada',
    diasPorSemana: 3,
    diasMinimos: 2,
    semanas: 12,
    minutos: [30, 45],
    implementos: { casa: { minimos: [], opcionales: ['barra_dominadas', 'banda', 'silla', 'colchoneta', 'banco'] } },
    soloCuerpo: true,
    formato: 'series',
    sesiones: [
      {
        id: 'A',
        nombre: 'A · Flexión y velita',
        huecos: [
          h(['empuje_h'], 'principal', { enfasis: 'Escalera de flexiones' }),
          h(['traccion_v', 'traccion_h'], 'principal', { enfasis: 'Escalera de dominadas' }),
          h(['sentadilla', 'unilateral'], 'principal'),
          h(['flexion_tronco'], 'core', { enfasis: 'Escalera de la velita' }),
          h(['antiextension'], 'core'),
        ],
      },
      {
        id: 'B',
        nombre: 'B · Pica y remo',
        huecos: [
          h(['empuje_v', 'empuje_h'], 'principal', { enfasis: 'Hombro' }),
          h(['traccion_h', 'traccion_v'], 'principal'),
          h(['unilateral', 'sentadilla'], 'principal'),
          h(['puente'], 'accesorio'),
          h(['flexion_tronco'], 'core', { enfasis: 'Escalera de la velita' }),
          h(['antirrotacion'], 'core'),
        ],
      },
    ],
    dosis: HIPERTROFIA,
    faseTecnica: { principiante: 2 },
    descargas: [7],
    progresion: {
      tipo: 'doble',
      texto:
        'Cuando todas las series llegan al tope del rango con buena técnica, sube al siguiente peldaño de la escalera y vuelve al mínimo del rango.',
    },
    fuentes: [F.kotarsky, F.calatayud, F.acsm2026],
    evidencia: 'media',
    evidenciaTexto:
      'Las flexiones progresivas dan ganancias de fuerza parecidas al press de banca (ensayos pequeños). Las escaleras de peldaños son convención de la comunidad de peso corporal.',
    origen: 'adaptado',
    adaptacion:
      'Las escaleras y sus peldaños son propios; la idea de progresar por peldaños viene de la comunidad de peso corporal.',
    sigue: ['tren-superior', 'cuerpo-completo-intermedio'],
    avisos: [
      'La velita y la vela cargan el cuello: nunca gires la cabeza arriba y evítalas con dolor cervical o embarazo.',
    ],
  },
  {
    id: 'bandas-en-casa',
    nombre: 'Fuerza con bandas en casa',
    resumen: 'Cuerpo completo con una banda larga y una minibanda, dos días por semana durante diez semanas.',
    paraQuien: 'Para quien entrena en casa con poco espacio y poco material.',
    lugares: ['casa'],
    niveles: ['principiante', 'intermedio'],
    objetivos: ['cuerpo_completo'],
    intensidad: 'suave',
    diasPorSemana: 2,
    diasMinimos: 2,
    semanas: 10,
    minutos: [30, 40],
    implementos: { casa: { minimos: ['banda'], opcionales: ['minibanda', 'colchoneta', 'silla'] } },
    soloCuerpo: false,
    formato: 'series',
    sesiones: [
      {
        id: 'A',
        nombre: 'Bandas A',
        huecos: [
          h(['sentadilla'], 'principal', { prefiere: ['banda'] }),
          h(['empuje_h'], 'principal', { prefiere: ['banda'] }),
          h(['bisagra'], 'principal', { prefiere: ['banda'] }),
          h(['traccion_h'], 'principal', { prefiere: ['banda'] }),
          h(['abduccion'], 'accesorio', { prefiere: ['minibanda'] }),
          h(['antirrotacion'], 'core', { prefiere: ['banda'] }),
        ],
      },
      {
        id: 'B',
        nombre: 'Bandas B',
        huecos: [
          h(['unilateral', 'sentadilla'], 'principal'),
          h(['empuje_v'], 'principal', { prefiere: ['banda'] }),
          h(['puente'], 'principal', { prefiere: ['minibanda'] }),
          h(['traccion_v', 'traccion_h'], 'principal', { prefiere: ['banda'] }),
          h(['aduccion', 'femoral'], 'accesorio', { prefiere: ['banda'] }),
          h(['antiextension'], 'core'),
        ],
      },
    ],
    dosis: { principiante: PRINCIPIANTE, intermedio: INTERMEDIO },
    faseTecnica: { principiante: 2 },
    descargas: [],
    progresion: {
      tipo: 'doble',
      texto:
        'Doble progresión: al llegar al tope del rango, usa una banda más dura o acórtala, y vuelve al mínimo del rango.',
    },
    fuentes: [F.colado, F.lopes, F.acsm2026],
    evidencia: 'media',
    evidenciaTexto:
      'Un ensayo de 10 semanas y 2 días por semana en mujeres sedentarias logró cambios parecidos con bandas y con máquinas; un metaanálisis con pocos estudios confirma fuerza similar.',
    origen: 'adaptado',
    adaptacion: 'Duración y frecuencia siguen el ensayo de Colado y Triplett; los ejercicios concretos son nuestros.',
    sigue: ['pierna-gluteo', 'torso-rodilla-amable'],
    avisos: ['Revisa la banda antes de cada sesión: si tiene cortes o grietas, cámbiala.'],
  },
  {
    id: 'core-espalda',
    nombre: 'Core y espalda (complemento corto)',
    resumen: 'Diez a veinte minutos de plancha, plancha lateral, pájaro-perro y sus progresiones.',
    paraQuien: 'Para sumar a cualquier programa o a la caminadora, o para quien quiere un core más firme.',
    lugares: ['casa', 'gimnasio'],
    niveles: ['principiante', 'intermedio', 'avanzado'],
    objetivos: ['core'],
    intensidad: 'suave',
    diasPorSemana: 3,
    diasMinimos: 2,
    semanas: 6,
    minutos: [10, 20],
    implementos: {
      casa: { minimos: [], opcionales: ['colchoneta', 'banda', 'rueda', 'mancuernas', 'barra_dominadas'] },
      gimnasio: { minimos: [], opcionales: ['polea', 'mancuernas'] },
    },
    soloCuerpo: true,
    formato: 'series',
    sesiones: [
      {
        id: 'A',
        nombre: 'Core A',
        huecos: [
          h(['flexion_tronco'], 'core', { enfasis: 'Flexión corta' }),
          h(['antirrotacion'], 'core', { enfasis: 'Lateral' }),
          h(['antiextension'], 'core'),
          h(['lumbar', 'antirrotacion'], 'core'),
        ],
      },
      {
        id: 'B',
        nombre: 'Core B',
        huecos: [
          h(['antiextension'], 'core'),
          h(['antirrotacion'], 'core'),
          h(['flexion_tronco'], 'core'),
          h(['antirrotacion', 'antiextension'], 'core', { enfasis: 'Acarreo o Pallof' }),
        ],
      },
    ],
    dosis: HIPERTROFIA,
    faseTecnica: { principiante: 1 },
    descargas: [],
    progresion: {
      tipo: 'doble',
      texto: `${DOBLE} En los de tiempo, suma segundos hasta el tope y luego sube de peldaño.`,
    },
    fuentes: [F.mcgill, F.acsm2026],
    evidencia: 'baja',
    evidenciaTexto:
      'La selección (curl-up, plancha lateral, pájaro-perro) viene de estudios de biomecánica de la columna; no hay ensayos de este programa. Hacer abdominales no quema la grasa de la barriga.',
    origen: 'adaptado',
    adaptacion: 'Ampliamos los tres ejercicios básicos de McGill con escaleras propias y un día de acarreo.',
    sigue: [],
    avisos: [],
  },
  {
    id: 'maquinas-gimnasio',
    nombre: 'Primeros días en el gimnasio con máquinas',
    resumen: 'Circuito de máquinas guiadas: poca técnica que aprender y todo el cuerpo trabajado.',
    paraQuien: 'Para quien empieza en el gimnasio y quiere ir sobre seguro.',
    lugares: ['gimnasio'],
    niveles: ['principiante'],
    objetivos: ['cuerpo_completo', 'pierna_gluteo'],
    intensidad: 'suave',
    diasPorSemana: 3,
    diasMinimos: 2,
    semanas: 10,
    minutos: [35, 50],
    implementos: {
      gimnasio: {
        minimos: ['prensa', 'maquina_pecho', 'jalon', 'remo_sentado'],
        opcionales: [
          'maquina_hombro',
          'maquina_curl_femoral',
          'maquina_extension',
          'abductora',
          'aductora',
          'maquina_hip_thrust',
          'maquina_gemelo',
          'polea',
        ],
      },
    },
    soloCuerpo: false,
    formato: 'series',
    sesiones: [
      {
        id: 'A',
        nombre: 'Máquinas A',
        huecos: [
          h(['sentadilla'], 'principal', { prefiere: ['prensa'] }),
          h(['empuje_h'], 'principal', { prefiere: ['maquina_pecho'] }),
          h(['traccion_v'], 'principal', { prefiere: ['jalon'] }),
          h(['femoral', 'bisagra'], 'accesorio', { prefiere: ['maquina_curl_femoral'] }),
          h(['empuje_v'], 'accesorio', { prefiere: ['maquina_hombro'] }),
          h(['abduccion'], 'accesorio', { prefiere: ['abductora'] }),
          h(['antiextension'], 'core'),
        ],
      },
      {
        id: 'B',
        nombre: 'Máquinas B',
        huecos: [
          h(['puente'], 'principal', { prefiere: ['maquina_hip_thrust'] }),
          h(['traccion_h'], 'principal', { prefiere: ['remo_sentado'] }),
          h(['cuadriceps', 'sentadilla'], 'accesorio', { prefiere: ['maquina_extension'] }),
          h(['empuje_h'], 'principal', { prefiere: ['maquina_pecho'] }),
          h(['aduccion', 'abduccion'], 'accesorio', { prefiere: ['aductora'] }),
          h(['gemelo'], 'accesorio', { prefiere: ['maquina_gemelo'] }),
          h(['antirrotacion'], 'core', { prefiere: ['polea'] }),
        ],
      },
    ],
    dosis: { principiante: PRINCIPIANTE },
    faseTecnica: { principiante: 2 },
    descargas: [],
    progresion: { tipo: 'doble', texto: DOBLE },
    fuentes: [F.westcott, F.acsm2026, F.acsm2009],
    evidencia: 'media',
    evidenciaTexto:
      'Programas de 10 semanas con máquinas aumentan masa magra y bajan grasa en adultos inactivos; la ACSM 2026 no encuentra diferencias entre máquinas y peso libre.',
    origen: 'adaptado',
    adaptacion:
      'Duración inspirada en los programas de 10 semanas que resume Westcott; la selección de máquinas es nuestra.',
    sigue: ['pierna-gluteo', 'cuerpo-completo-intermedio', 'fuerza-barra'],
    avisos: ['Pide a alguien del gimnasio que te muestre cómo se ajusta cada máquina el primer día.'],
  },
  {
    id: 'tren-superior',
    nombre: 'Tren superior: brazos, pecho, espalda y hombros',
    resumen: 'Más volumen arriba, con un mínimo de pierna y core para no perder el equilibrio.',
    paraQuien: 'Para quien quiere brazos, pecho, espalda u hombros más fuertes.',
    lugares: ['casa', 'gimnasio'],
    niveles: ['principiante', 'intermedio', 'avanzado'],
    objetivos: ['tren_superior'],
    intensidad: 'moderada',
    diasPorSemana: 3,
    diasMinimos: 2,
    semanas: 10,
    minutos: [40, 55],
    implementos: {
      casa: {
        minimos: ['banda'],
        opcionales: ['mancuernas', 'kettlebell', 'barra_dominadas', 'banco', 'silla', 'colchoneta'],
      },
      gimnasio: { minimos: GIM_BASICO, opcionales: GIM_RESTO },
    },
    soloCuerpo: false,
    formato: 'series',
    sesiones: [
      {
        id: 'A',
        nombre: 'A · Pecho y espalda',
        huecos: [
          h(['empuje_h'], 'principal'),
          h(['traccion_v', 'traccion_h'], 'principal'),
          h(['empuje_v'], 'principal'),
          h(['traccion_h'], 'principal'),
          h(['biceps'], 'accesorio'),
          h(['triceps'], 'accesorio'),
          h(['sentadilla', 'puente'], 'accesorio', { enfasis: 'Mínimo de pierna' }),
        ],
      },
      {
        id: 'B',
        nombre: 'B · Espalda y hombro',
        huecos: [
          h(['traccion_h'], 'principal'),
          h(['empuje_h'], 'principal'),
          h(['hombro'], 'accesorio'),
          h(['traccion_v', 'traccion_h'], 'principal'),
          h(['triceps'], 'accesorio'),
          h(['biceps'], 'accesorio'),
          h(['bisagra', 'puente'], 'accesorio', { enfasis: 'Mínimo de pierna' }),
        ],
      },
      {
        id: 'C',
        nombre: 'C · Hombro y brazos',
        huecos: [
          h(['empuje_v'], 'principal'),
          h(['traccion_v', 'traccion_h'], 'principal'),
          h(['empuje_h'], 'accesorio'),
          h(['hombro'], 'accesorio'),
          h(['biceps', 'triceps'], 'accesorio'),
          h(['unilateral', 'sentadilla'], 'accesorio', { enfasis: 'Mínimo de pierna' }),
          h(['antiextension'], 'core'),
        ],
      },
    ],
    dosis: HIPERTROFIA,
    faseTecnica: { principiante: 2, intermedio: 1 },
    descargas: [6],
    progresion: { tipo: 'doble', texto: DOBLE },
    fuentes: [F.roberts, F.schoenfeldVolumen, F.acsm2026],
    evidencia: 'media',
    evidenciaTexto:
      'Las mujeres ganan fuerza de tren superior en proporción igual o mayor que los hombres; más series semanales dan más crecimiento. El reparto concreto es nuestro.',
    origen: 'propio',
    adaptacion: 'Las tres plantillas y el mínimo semanal de pierna (unas 4 series) son nuestros.',
    sigue: ['torso-pierna-4', 'calistenia-escaleras'],
    avisos: [
      'Lo que más cambia el contorno del brazo es la grasa, que baja con déficit calórico; entrenar no lo hace más grueso con este volumen.',
    ],
  },
  {
    id: 'empuje-traccion-pierna',
    nombre: 'Empuje / tracción / pierna (avanzado)',
    resumen: 'Cinco días rotando empuje, tracción y pierna, con 12-20 series por músculo y semana.',
    paraQuien: 'Para quien lleva más de 1-2 años entrenando y progresa despacio.',
    lugares: ['gimnasio'],
    niveles: ['avanzado'],
    objetivos: ['fuerza', 'cuerpo_completo'],
    intensidad: 'alta',
    diasPorSemana: 5,
    diasMinimos: 4,
    semanas: 12,
    minutos: [60, 80],
    implementos: { gimnasio: { minimos: ['barra', 'rack', 'banco', 'polea'], opcionales: GIM_TODO } },
    soloCuerpo: false,
    formato: 'series',
    sesiones: [
      {
        id: 'A',
        nombre: 'Empuje',
        huecos: [
          h(['empuje_h'], 'principal', { prefiere: ['barra'] }),
          h(['empuje_v'], 'principal'),
          h(['empuje_h'], 'accesorio', { enfasis: 'Inclinado o aperturas' }),
          h(['hombro'], 'accesorio'),
          h(['triceps'], 'accesorio'),
        ],
      },
      {
        id: 'B',
        nombre: 'Tracción',
        huecos: [
          h(['traccion_v'], 'principal'),
          h(['traccion_h'], 'principal', { prefiere: ['barra'] }),
          h(['traccion_h', 'traccion_v'], 'accesorio'),
          h(['hombro'], 'accesorio', { enfasis: 'Deltoides posterior' }),
          h(['biceps'], 'accesorio'),
        ],
      },
      {
        id: 'C',
        nombre: 'Pierna',
        huecos: [
          h(['sentadilla'], 'principal', { prefiere: ['barra'] }),
          h(['bisagra'], 'principal', { prefiere: ['barra'] }),
          h(['unilateral'], 'accesorio'),
          h(['femoral', 'bisagra'], 'accesorio'),
          h(['gemelo'], 'accesorio'),
          h(['flexion_tronco', 'antiextension'], 'core'),
        ],
      },
    ],
    dosis: { avanzado: AVANZADO },
    faseTecnica: {},
    descargas: [6, 12],
    progresion: {
      tipo: 'doble',
      texto: `${DOBLE} La periodización por bloques es opcional: según la ACSM 2026 no supera de forma consistente a la progresión simple.`,
    },
    fuentes: [F.acsm2009, F.acsm2026, F.schoenfeldVolumen, F.schoenfeldFrecuencia],
    evidencia: 'media',
    evidenciaTexto: 'Las dosis de volumen y frecuencia son de metaanálisis; la división de tres días es convención.',
    origen: 'propio',
    adaptacion: 'La plantilla completa es nuestra.',
    sigue: [],
    avisos: [],
  },
  {
    id: 'pf-base-force',
    nombre: 'Base de preparación física (tipo FORCE)',
    resumen: 'Fuerza, aguante y core en 6 semanas con el peso del cuerpo o una mochila con peso.',
    paraQuien: 'Para quien ya terminó un plan de inicio y quiere una base física general, como la de un aspirante.',
    lugares: ['casa'],
    niveles: ['principiante', 'intermedio'],
    objetivos: ['preparacion', 'cuerpo_completo'],
    intensidad: 'moderada',
    diasPorSemana: 3,
    diasMinimos: 2,
    semanas: 6,
    minutos: [30, 50],
    implementos: { casa: { minimos: [], opcionales: [...CASA_BASICA, 'escalon'] } },
    soloCuerpo: true,
    formato: 'series',
    rodillaMax: 'media',
    sesiones: [
      {
        id: 'A',
        nombre: 'A · Empujar y agacharse',
        huecos: [
          h(['sentadilla'], 'principal', { enfasis: 'Piernas' }),
          h(['traccion_h'], 'principal', { enfasis: 'Remo (mochila)' }),
          h(['unilateral'], 'principal', { enfasis: 'Zancada' }),
          h(['empuje_h'], 'principal', { enfasis: 'Flexiones' }),
          h(['antirrotacion'], 'core', { enfasis: 'Plancha lateral' }),
        ],
      },
      {
        id: 'B',
        nombre: 'B · Levantar y cargar',
        huecos: [
          h(['bisagra'], 'principal', { enfasis: 'Peso muerto (mochila)' }),
          h(['unilateral', 'sentadilla'], 'principal', { enfasis: 'Subida a silla' }),
          h(['empuje_v', 'empuje_h'], 'principal'),
          h(['puente'], 'accesorio'),
          h(['antiextension'], 'core', { enfasis: 'Hollow o dead bug' }),
        ],
      },
    ],
    dosis: { principiante: PRINCIPIANTE, intermedio: INTERMEDIO },
    faseTecnica: { principiante: 2 },
    descargas: [],
    progresion: {
      tipo: 'doble',
      texto: `${DOBLE} Como en la guía FORCE, sube primero las vueltas: 1 en las semanas 1-2, 2 en las 3-4 y 3 en las 5-6.`,
    },
    fuentes: [F.force, F.acsm2009, F.acsm2026],
    evidencia: 'media',
    evidenciaTexto:
      'Es un programa institucional sin ensayo propio, pero sigue principios con buena evidencia: fuerza 2-3 veces por semana y trabajo de aguante.',
    origen: 'adaptado',
    adaptacion:
      'Redactado por nosotros a partir de la estructura de la guía (activación, fuerza en superseries, intervalos, core). Los burpees y saltos se cambian por versiones sin impacto para cuidar las rodillas. Mide el avance con la batería de pruebas al empezar y al terminar.',
    sigue: ['pf-rumbo-militar', 'cuerpo-completo-intermedio'],
    avisos: ['Haz la batería de pruebas antes de empezar y en la semana 6: así ves cuánto mejoraste.'],
  },
  {
    id: 'pf-rumbo-militar',
    nombre: 'Rumbo a la prueba física: flexiones y abdominales',
    resumen: 'Ocho semanas para subir tus flexiones y abdominales con técnica de prueba, con metas medidas.',
    paraQuien: 'Para quien quiere una meta concreta y medible, como las pruebas de ingreso de las fuerzas armadas.',
    lugares: ['casa'],
    niveles: ['principiante', 'intermedio'],
    objetivos: ['preparacion', 'tren_superior', 'core'],
    intensidad: 'moderada',
    diasPorSemana: 3,
    diasMinimos: 2,
    semanas: 8,
    minutos: [25, 40],
    implementos: { casa: { minimos: [], opcionales: ['silla', 'colchoneta', 'banco', 'mancuernas'] } },
    soloCuerpo: true,
    formato: 'series',
    rodillaMax: 'media',
    sesiones: [
      {
        id: 'A',
        nombre: 'A · Flexiones',
        huecos: [
          h(['empuje_h'], 'principal', { enfasis: 'Flexiones: tu peldaño' }),
          h(['empuje_h'], 'principal', { enfasis: 'Flexiones: un peldaño más fácil' }),
          h(['traccion_h', 'traccion_v'], 'accesorio'),
          h(['triceps', 'empuje_v', 'antirrotacion'], 'accesorio'),
          h(['antiextension'], 'core'),
        ],
      },
      {
        id: 'B',
        nombre: 'B · Abdominales y piernas',
        huecos: [
          h(['flexion_tronco'], 'principal', { enfasis: 'Abdominal de prueba' }),
          h(['sentadilla'], 'principal'),
          h(['antiextension'], 'core'),
          h(['puente', 'bisagra'], 'accesorio'),
          h(['antirrotacion'], 'core'),
        ],
      },
    ],
    dosis: {
      principiante: { ...PRINCIPIANTE, principal: d(4, 5, 12, 2, 90) },
      intermedio: { ...INTERMEDIO, principal: d(5, 6, 15, 1, 90) },
    },
    faseTecnica: { principiante: 1 },
    descargas: [],
    progresion: {
      tipo: 'doble',
      texto:
        'Cada semana, 1-2 repeticiones más por serie. Cuando logres 3 × 12, pasa al siguiente peldaño: pared, mesa, silla, suelo. Haz una prueba de práctica cada 2 semanas.',
    },
    fuentes: [F.adf, F.acsm2009, F.kotarsky],
    evidencia: 'media',
    evidenciaTexto:
      'Las metas vienen de estándares oficiales de ingreso; la progresión de carga es la de la ACSM. Las flexiones progresivas dan ganancias de fuerza parecidas al press de banca.',
    origen: 'adaptado',
    adaptacion:
      'La estructura de 3 días, las series y la escalera de flexiones son nuestras, siguiendo los consejos del folleto. El aguante lo haces en la caminadora (plan 10×1 en cuesta o Mochila en cuesta) en vez de correr.',
    sigue: ['calistenia-escaleras', 'pf-base-force'],
    avisos: [
      'Flexión de prueba: bajas hasta que el brazo queda paralelo al suelo y el cuerpo va recto. Cuenta solo las bien hechas.',
    ],
  },
  {
    id: 'pf-circuito-7',
    nombre: 'Circuito de 7 minutos con progresión',
    resumen: '12 ejercicios seguidos con el peso del cuerpo: de 1 a 3 vueltas en 6 semanas, sin saltos.',
    paraQuien: 'Para días con poco tiempo, cuando ya tienes la técnica básica. No como primer plan.',
    lugares: ['casa'],
    niveles: ['principiante', 'intermedio'],
    objetivos: ['preparacion', 'quema'],
    intensidad: 'alta',
    diasPorSemana: 3,
    diasMinimos: 2,
    semanas: 6,
    minutos: [12, 30],
    implementos: { casa: { minimos: [], opcionales: ['silla', 'colchoneta'] } },
    soloCuerpo: true,
    formato: 'circuito',
    circuito: {
      principiante: { trabajo: 20, pausa: 20, vueltas: 1, pausaVuelta: 120 },
      intermedio: { trabajo: 30, pausa: 10, vueltas: 2, pausaVuelta: 90 },
    },
    rodillaMax: 'media',
    sesiones: [
      {
        id: 'A',
        nombre: 'Los 12',
        huecos: [
          h(['sentadilla'], 'principal'),
          h(['empuje_h'], 'principal'),
          h(['flexion_tronco'], 'core'),
          h(['unilateral', 'sentadilla'], 'principal', { enfasis: 'Subida a silla' }),
          h(['triceps', 'empuje_h'], 'accesorio', { enfasis: 'Fondos en silla' }),
          h(['antiextension'], 'core', { enfasis: 'Plancha' }),
          h(['puente'], 'accesorio'),
          h(['antirrotacion'], 'core', { enfasis: 'Plancha lateral' }),
        ],
      },
    ],
    dosis: { principiante: PRINCIPIANTE, intermedio: INTERMEDIO },
    faseTecnica: {},
    descargas: [],
    progresion: {
      tipo: 'circuito',
      texto:
        'Semanas 1-2: 1 vuelta de 20 s con 20 s de pausa. Semanas 3-4: 30 s con 10 s. Semanas 5-6: 2-3 vueltas, como sugieren los autores. Esfuerzo de 7-8 sobre 10.',
    },
    fuentes: [F.klika, F.circuito],
    evidencia: 'baja',
    evidenciaTexto:
      'Es un diseño basado en una revisión de la literatura, no un ensayo. Los circuitos de fuerza sí tienen metaanálisis a favor; para fuerza máxima no es lo mejor.',
    origen: 'adaptado',
    adaptacion:
      'Los saltos de tijera y las rodillas arriba van al calentamiento marchando; la zancada pasa a subida a silla o puente. Las vueltas y tiempos por nivel son nuestros.',
    sigue: ['circuito-quema', 'pf-base-force'],
    avisos: ['Es intenso: si te falta el aire para hablar, alarga la pausa. No lo hagas como tu primer plan.'],
  },
  {
    id: 'rodilla-y-cadera',
    nombre: 'Rodilla y cadera fuertes',
    resumen: 'Cadera y cuádriceps fuertes sin cargar la rodilla: la base del tratamiento del dolor de rodilla.',
    paraQuien: 'Para rodillas delicadas o con molestias al subir escaleras, agacharse o caminar en bajada.',
    lugares: ['casa', 'gimnasio'],
    niveles: ['principiante', 'intermedio'],
    objetivos: ['rodilla', 'pierna_gluteo'],
    intensidad: 'suave',
    diasPorSemana: 3,
    diasMinimos: 2,
    semanas: 8,
    minutos: [25, 40],
    implementos: {
      casa: { minimos: [], opcionales: ['minibanda', 'banda', 'silla', 'colchoneta', 'escalon', 'mancuernas'] },
      gimnasio: { minimos: [], opcionales: GIM_TODO },
    },
    soloCuerpo: true,
    formato: 'series',
    rodillaMax: 'media',
    sesiones: [
      {
        id: 'A',
        nombre: 'A · Cadera',
        huecos: [
          h(['puente'], 'principal', { enfasis: 'Glúteo' }),
          h(['abduccion'], 'principal', { enfasis: 'Glúteo medio' }),
          h(['cuadriceps', 'sentadilla'], 'principal', { enfasis: 'Cuádriceps', rodillaMax: 'media', desdeSemana: 3 }),
          h(['traccion_h', 'traccion_v'], 'accesorio'),
          h(['antirrotacion'], 'core'),
        ],
      },
      {
        id: 'B',
        nombre: 'B · Rodilla',
        huecos: [
          h(['sentadilla', 'cuadriceps'], 'principal', { enfasis: 'Sentadilla a silla', rodillaMax: 'media' }),
          h(['bisagra', 'puente'], 'principal'),
          h(['abduccion'], 'accesorio'),
          h(['gemelo'], 'accesorio'),
          h(['antiextension'], 'core'),
        ],
      },
    ],
    dosis: { principiante: PRINCIPIANTE, intermedio: INTERMEDIO },
    faseTecnica: { principiante: 2, intermedio: 1 },
    descargas: [],
    progresion: {
      tipo: 'doble',
      texto: `${DOBLE} El dolor durante el ejercicio puede llegar a 2-3 de 10 si baja al día siguiente; si sube, vuelve al peldaño anterior.`,
    },
    fuentes: [F.willy, F.crossley, F.rodillaObesidad],
    evidencia: 'alta',
    evidenciaTexto:
      'Las guías clínicas recomiendan combinar ejercicio de cadera y de rodilla para el dolor de rodilla; el ejercicio reduce dolor y mejora la función también con sobrepeso.',
    origen: 'adaptado',
    adaptacion:
      'Las sesiones A/B, el orden (primero cadera, luego rodilla desde la semana 3) y la regla de dolor de 0 a 10 son nuestras, a partir de las guías.',
    sigue: ['torso-rodilla-amable', 'pierna-gluteo'],
    avisos: ['Si la rodilla se hincha, se bloquea o falla, consulta antes de seguir.'],
  },
  {
    id: 'pf-soldado-h2f',
    nombre: 'Entrenamiento de soldado: preparación, core y aguante',
    resumen:
      'Ocho semanas al estilo de la doctrina H2F del ejército de EE. UU.: preparar el cuerpo, trabajar y recuperar, con un bloque de core en cuatro direcciones.',
    paraQuien:
      'Para quien vuelve a entrenar tras años de deporte y quiere una rutina ordenada, con disciplina de cuartel.',
    lugares: ['casa'],
    niveles: ['principiante', 'intermedio'],
    objetivos: ['preparacion', 'core', 'cuerpo_completo'],
    intensidad: 'moderada',
    diasPorSemana: 3,
    diasMinimos: 2,
    semanas: 8,
    minutos: [30, 45],
    implementos: { casa: { minimos: [], opcionales: [...CASA_BASICA, 'escalon'] } },
    soloCuerpo: true,
    formato: 'series',
    rodillaMax: 'media',
    sesiones: [
      {
        id: 'A',
        nombre: 'A · Core y fuerza',
        huecos: [
          h(['flexion_tronco'], 'core', { enfasis: 'Core 1: flexión con piernas dobladas' }),
          h(['antirrotacion'], 'core', { enfasis: 'Core 2: de lado' }),
          h(['puente'], 'accesorio', { enfasis: 'Core 3: puente de espalda' }),
          h(['antirrotacion', 'lumbar'], 'core', { enfasis: 'Core 4: a cuatro patas' }),
          h(['sentadilla'], 'principal', { enfasis: 'Piernas' }),
          h(['empuje_h'], 'principal', { enfasis: 'Flexiones' }),
          h(['traccion_h', 'traccion_v'], 'principal', { enfasis: 'Remo (mochila)', desdeSemana: 5 }),
        ],
      },
      {
        id: 'B',
        nombre: 'B · Piernas y aguante',
        huecos: [
          h(['unilateral', 'sentadilla'], 'principal', { enfasis: 'Zancada o subida a silla' }),
          h(['bisagra', 'puente'], 'principal', { enfasis: 'Levantar del suelo' }),
          h(['empuje_h'], 'accesorio'),
          h(['antiextension'], 'core', { enfasis: 'Plancha (prueba del AFT)' }),
          h(['gemelo'], 'accesorio'),
        ],
      },
    ],
    dosis: {
      principiante: { ...PRINCIPIANTE, core: d(2, 5, 10, 2, 45, 30, 60) },
      intermedio: { ...INTERMEDIO, core: d(2, 10, 12, 2, 45, 45, 60) },
    },
    faseTecnica: { principiante: 2 },
    descargas: [],
    progresion: {
      tipo: 'doble',
      texto: `${DOBLE} En el core: 30 s por ejercicio en las semanas 1-2, 45 s en las 3-4 y 60 s desde la 5. El remo con mochila entra en la semana 5.`,
    },
    fuentes: [F.h2f, F.aft, F.acsm2009],
    evidencia: 'baja',
    evidenciaTexto:
      'Es doctrina institucional, sin ensayo propio. La progresión de carga sigue a la ACSM; la plancha del AFT 2025 pide 1:25 como mínimo para ambos sexos.',
    origen: 'adaptado',
    adaptacion:
      'Solo tomamos el orden de la doctrina H2F (preparar, trabajar, recuperar). Los ejercicios exactos de su bloque de core y de sus rutinas de calentamiento no los pudimos verificar en el manual de ejercicios (ATP 7-22.02), así que el core en cuatro direcciones, las series y las semanas son nuestros, elegidos por patrones.',
    sigue: ['pf-base-force', 'pf-rumbo-militar'],
    avisos: [
      'Empieza cada sesión con 5-10 minutos de movilidad dinámica y termina con estiramientos suaves: es la parte de preparación y recuperación de la doctrina.',
      'Para medirte: plancha al fallo con buena técnica al empezar y en la semana 8.',
    ],
  },
  {
    id: 'pf-11-minutos',
    nombre: '11 minutos diarios',
    resumen:
      'Cinco ejercicios seguidos en unos 11 minutos, casi todos los días: un hábito corto, inspirado en el plan 5BX de la fuerza aérea canadiense.',
    paraQuien: 'Para crear el hábito de moverte cada día, o para los días sin ánimo ni tiempo.',
    lugares: ['casa'],
    niveles: ['principiante', 'intermedio'],
    objetivos: ['preparacion', 'core'],
    intensidad: 'suave',
    diasPorSemana: 5,
    diasMinimos: 3,
    semanas: 8,
    minutos: [11, 16],
    implementos: { casa: { minimos: [], opcionales: ['colchoneta', 'silla'] } },
    soloCuerpo: true,
    formato: 'circuito',
    circuito: {
      principiante: { trabajo: 40, pausa: 20, vueltas: 2, pausaVuelta: 30 },
      intermedio: { trabajo: 50, pausa: 10, vueltas: 2, pausaVuelta: 30 },
    },
    rodillaMax: 'media',
    sesiones: [
      {
        id: 'A',
        nombre: 'Los 5',
        huecos: [
          h(['bisagra'], 'accesorio', { enfasis: 'Tocar los pies (flexibilidad)' }),
          h(['flexion_tronco'], 'core', { enfasis: 'Abdominal' }),
          h(['lumbar', 'antirrotacion'], 'core', { enfasis: 'Extensión de espalda' }),
          h(['empuje_h'], 'principal', { enfasis: 'Flexiones' }),
          h(['sentadilla', 'unilateral'], 'principal', { enfasis: 'Piernas y pulso' }),
        ],
      },
    ],
    dosis: { principiante: PRINCIPIANTE, intermedio: INTERMEDIO },
    faseTecnica: {},
    descargas: [],
    progresion: {
      tipo: 'circuito',
      texto:
        'Cada semana que completes las dos vueltas a buen ritmo, haz un 10 % más de repeticiones en el mismo tiempo. Cuando una flexión salga fácil, sube al siguiente peldaño.',
    },
    fuentes: [F.rcaf, F.oms2020],
    evidencia: 'baja',
    evidenciaTexto:
      'El plan original es histórico y no tiene ensayos modernos. Moverse a diario suma a los 150-300 minutos semanales que pide la OMS, pero 11 minutos solos no bastan.',
    origen: 'adaptado',
    adaptacion:
      'Solo tomamos la idea general: cinco ejercicios (flexibilidad, abdominal, espalda, flexión y uno de pulso) en unos 11 minutos. No usamos sus tablas de niveles; las vueltas, tiempos y la subida del 10 % son nuestros. El trote con saltos se cambia por sentadilla o marcha rápida en el sitio, o 2-3 minutos de caminadora, para cuidar las rodillas.',
    sigue: ['primeros-pasos', 'pf-base-force'],
    avisos: ['Si quieres más pulso, cambia la última estación por 2-3 minutos de marcha rápida en la caminadora.'],
  },
  {
    id: 'pf-snacks',
    nombre: 'Snacks de ejercicio: ráfagas cortas',
    resumen: 'Una ráfaga de 2-5 minutos que repites 2 o 3 veces en el mismo día, 3 días por semana durante 6 semanas.',
    paraQuien: 'Para los días sin tiempo de entrenar: mejora tu capacidad aeróbica en pocos minutos sueltos.',
    lugares: ['casa'],
    niveles: ['principiante', 'intermedio'],
    objetivos: ['preparacion'],
    intensidad: 'moderada',
    diasPorSemana: 3,
    diasMinimos: 3,
    semanas: 6,
    minutos: [5, 10],
    implementos: { casa: { minimos: [], opcionales: ['silla', 'escalon'] } },
    soloCuerpo: true,
    formato: 'circuito',
    circuito: {
      principiante: { trabajo: 20, pausa: 40, vueltas: 1, pausaVuelta: 0 },
      intermedio: { trabajo: 30, pausa: 30, vueltas: 1, pausaVuelta: 0 },
    },
    rodillaMax: 'media',
    sesiones: [
      {
        id: 'A',
        nombre: 'Ráfaga',
        huecos: [
          h(['unilateral', 'sentadilla'], 'principal', { enfasis: 'Subidas al escalón o zancada atrás' }),
          h(['sentadilla'], 'principal', { enfasis: 'Sentadilla rápida a la silla' }),
          h(['antiextension'], 'core', { enfasis: 'Escalador lento' }),
        ],
      },
    ],
    dosis: { principiante: PRINCIPIANTE, intermedio: INTERMEDIO },
    faseTecnica: {},
    descargas: [],
    progresion: {
      tipo: 'circuito',
      texto:
        'Semanas 1-2: 2 ráfagas al día. Semanas 3-6: 3 ráfagas, con 1-4 horas entre una y otra. Esfuerzo fuerte pero controlado (puedes decir frases cortas).',
    },
    fuentes: [F.jenkins, F.snacks],
    evidencia: 'media',
    evidenciaTexto:
      'Un metaanálisis de 11 ensayos en adultos inactivos encontró que los snacks mejoran la capacidad aeróbica (certeza moderada) y que casi todos los cumplen; no cambiaron la grasa corporal ni la fuerza de piernas.',
    origen: 'adaptado',
    adaptacion:
      'Los estudios usan sobre todo subir escaleras. Nosotros damos una ráfaga con escalón, sentadilla y escalador para casa; los tiempos por nivel son nuestros. Con escaleras o la caminadora en cuesta alta (20-60 s rápido) vale igual.',
    sigue: ['pf-11-minutos', 'pf-circuito-7'],
    avisos: [
      'Esta sesión es UNA ráfaga: repítela 2 o 3 veces el mismo día, dejando 1-4 horas entre una y otra.',
      'Sirve para el corazón y los pulmones, no para bajar grasa por sí sola: eso lo mueve sobre todo el déficit calórico.',
    ],
  },
  {
    id: 'fuerza-nhs-5-semanas',
    nombre: 'Fuerza y flexibilidad: 5 semanas para empezar',
    resumen:
      'Una sesión corta sin material, 3 veces por semana durante 5 semanas, que suma un ejercicio nuevo cada pocas semanas.',
    paraQuien: 'Para quien nunca ha entrenado y quiere empezar desde cero, sin material y sin agobios.',
    lugares: ['casa'],
    niveles: ['principiante'],
    objetivos: ['cuerpo_completo', 'core'],
    intensidad: 'suave',
    diasPorSemana: 3,
    diasMinimos: 2,
    semanas: 5,
    minutos: [20, 35],
    implementos: { casa: { minimos: [], opcionales: ['silla', 'colchoneta'] } },
    soloCuerpo: true,
    formato: 'series',
    rodillaMax: 'media',
    sesiones: [
      {
        id: 'A',
        nombre: 'Fuerza y flexibilidad',
        huecos: [
          h(['sentadilla'], 'principal', { enfasis: 'Sentadilla a la silla' }),
          h(['empuje_h'], 'principal', { enfasis: 'Flexión: pared, luego mesa' }),
          h(['bisagra'], 'accesorio', { enfasis: 'Cadera y estiramiento de la parte de atrás del muslo' }),
          h(['puente'], 'accesorio', { enfasis: 'Glúteo', desdeSemana: 2 }),
          h(['unilateral', 'sentadilla'], 'accesorio', { enfasis: 'Zancada atrás con apoyo', desdeSemana: 4 }),
          h(['antiextension'], 'core', { enfasis: 'Plancha de rodillas', desdeSemana: 4 }),
        ],
      },
    ],
    dosis: { principiante: { ...PRINCIPIANTE, principal: d(2, 8, 10, 2, 75) } },
    faseTecnica: { principiante: 2 },
    descargas: [],
    progresion: {
      tipo: 'doble',
      texto:
        'Semana 1: 2 × 8. Semana 2: 2 × 10 y entra el puente. Semana 3: 3 × 10 y la flexión pasa de la pared a la mesa. Semana 4: entran la zancada con apoyo y la plancha. Semana 5: sesión completa de 30-35 minutos.',
    },
    fuentes: [F.nhs, F.acsm2009, F.oms2020],
    evidencia: 'baja',
    evidenciaTexto:
      'El formato es el de un plan público del NHS, sin ensayo propio. Las dosis (pocas series, sin llegar al fallo) son las que la ACSM recomienda a quien empieza.',
    origen: 'adaptado',
    adaptacion:
      'Del NHS tomamos solo el formato: 5 semanas, 3 sesiones por semana, sin material, con calentamiento, fuerza, flexibilidad y vuelta a la calma. La lista de ejercicios por semana no la pudimos confirmar en la fuente oficial, así que los ejercicios y cuándo entra cada uno son nuestros.',
    sigue: ['primeros-pasos', 'cuerpo-completo-suelo-pelvico', 'flexiones-progresivas'],
    avisos: [
      'Termina cada sesión con estiramientos suaves de muslo, gemelo, pecho y espalda: 20-30 s cada uno, sin rebotes.',
    ],
  },
  {
    id: 'flexiones-progresivas',
    nombre: 'Flexiones progresivas: de la pared al suelo',
    resumen: 'Ocho semanas subiendo peldaños: pared, mesa, silla, rodillas y suelo, hasta la flexión completa y más.',
    paraQuien: 'Para quien quiere lograr flexiones completas o hacer más, empiece en la pared o en el suelo.',
    lugares: ['casa'],
    niveles: ['principiante', 'intermedio', 'avanzado'],
    objetivos: ['calistenia', 'tren_superior'],
    intensidad: 'moderada',
    diasPorSemana: 3,
    diasMinimos: 2,
    semanas: 8,
    minutos: [20, 35],
    implementos: { casa: { minimos: [], opcionales: ['silla', 'colchoneta', 'banda', 'banco', 'barra_dominadas'] } },
    soloCuerpo: true,
    formato: 'series',
    sesiones: [
      {
        id: 'A',
        nombre: 'A · Tu peldaño',
        huecos: [
          h(['empuje_h'], 'principal', { enfasis: 'Flexiones: tu peldaño' }),
          h(['empuje_h'], 'principal', { enfasis: 'Flexiones: un peldaño más fácil' }),
          h(['traccion_h', 'traccion_v'], 'accesorio', { enfasis: 'Remo bajo la mesa o con banda' }),
          h(['antiextension'], 'core', { enfasis: 'Plancha' }),
        ],
      },
      {
        id: 'B',
        nombre: 'B · Peldaño y tríceps',
        huecos: [
          h(['empuje_h'], 'principal', { enfasis: 'Flexiones: tu peldaño' }),
          h(['triceps', 'empuje_h'], 'accesorio', { enfasis: 'Tríceps' }),
          h(['traccion_h', 'traccion_v'], 'accesorio', { enfasis: 'Remo' }),
          h(['antirrotacion'], 'core'),
        ],
      },
    ],
    dosis: {
      principiante: { ...PRINCIPIANTE, principal: d(4, 6, 12, 2, 90) },
      intermedio: { ...INTERMEDIO, principal: d(5, 6, 12, 1, 90) },
      avanzado: { ...AVANZADO, principal: d(5, 6, 12, 1, 120) },
    },
    faseTecnica: { principiante: 1 },
    descargas: [],
    progresion: {
      tipo: 'doble',
      texto:
        'Cuando hagas 12 en todas las series con el cuerpo recto, sube de peldaño: pared, encimera, mesa, silla, rodillas, completa, pies elevados, arquero. Mide tus flexiones máximas cada 2 semanas.',
    },
    fuentes: [F.kotarsky, F.calatayud, F.acsm2009],
    evidencia: 'media',
    evidenciaTexto:
      'Dos ensayos pequeños muestran que las flexiones con progresión dan ganancias de fuerza parecidas al press de banca. Se hicieron en hombres; en mujeres es razonable esperar lo mismo, pero no está medido.',
    origen: 'adaptado',
    adaptacion:
      'La escalera de peldaños, las series y el remo y el core de complemento son nuestros. Kotarsky usó 4 semanas a 3 días; nosotros alargamos a 8 para dar tiempo a subir varios peldaños.',
    sigue: ['calistenia-escaleras', 'pf-rumbo-militar', 'tren-superior'],
    avisos: ['El remo bajo la mesa solo con una mesa firme que no se vuelque; si dudas, usa la banda.'],
  },
  {
    id: 'cuerpo-completo-suelo-pelvico',
    nombre: 'Cuerpo completo cuidando el suelo pélvico',
    resumen:
      'Brazos, pecho, glúteos, piernas y core en 12 semanas, sin saltos y con activación del suelo pélvico en cada calentamiento.',
    paraQuien:
      'Para quien empieza y quiere trabajar todo el cuerpo sin impacto, cuidando el suelo pélvico (por ejemplo, con escapes leves al saltar o toser).',
    lugares: ['casa'],
    niveles: ['principiante', 'intermedio'],
    objetivos: ['cuerpo_completo', 'pierna_gluteo', 'core'],
    intensidad: 'suave',
    diasPorSemana: 3,
    diasMinimos: 2,
    semanas: 12,
    minutos: [35, 45],
    implementos: { casa: { minimos: [], opcionales: [...CASA_BASICA, 'escalon'] } },
    soloCuerpo: true,
    formato: 'series',
    rodillaMax: 'media',
    sesiones: [
      {
        id: 'A',
        nombre: 'A · Glúteo y empuje',
        huecos: [
          h(['puente'], 'principal', { enfasis: 'Glúteo: puente o hip thrust en el sofá' }),
          h(['sentadilla'], 'principal', { enfasis: 'Sentadilla a la silla' }),
          h(['empuje_h'], 'principal', { enfasis: 'Flexión inclinada' }),
          h(['traccion_h', 'traccion_v'], 'principal', { enfasis: 'Remo' }),
          h(['abduccion'], 'accesorio', { enfasis: 'Glúteo medio' }),
          h(['antiextension'], 'core', { enfasis: 'Dead bug o plancha, exhalando en el esfuerzo' }),
        ],
      },
      {
        id: 'B',
        nombre: 'B · Pierna y brazos',
        huecos: [
          h(['unilateral', 'sentadilla'], 'principal', { enfasis: 'Zancada atrás o subida al escalón' }),
          h(['bisagra', 'puente'], 'principal', { enfasis: 'Cadera' }),
          h(['empuje_h'], 'principal', { enfasis: 'Empuje: flexión o press en el suelo' }),
          h(['biceps', 'traccion_h'], 'accesorio', { enfasis: 'Brazos: bíceps' }),
          h(['triceps', 'empuje_h'], 'accesorio', { enfasis: 'Brazos: tríceps' }),
          h(['antirrotacion'], 'core', { enfasis: 'Pallof o pájaro-perro' }),
          h(['flexion_tronco'], 'core', { enfasis: 'Hacia la velita', desdeSemana: 7 }),
        ],
      },
    ],
    dosis: { principiante: PRINCIPIANTE, intermedio: INTERMEDIO },
    faseTecnica: { principiante: 2, intermedio: 1 },
    descargas: [8],
    progresion: {
      tipo: 'doble',
      texto: `${DOBLE} Semanas 1-4: 2 × 12-15 sin saltos. Semanas 5-8: 3 × 10-12 con más carga. Semanas 9-12: 3 × 8-12; el impacto ligero (marcha rápida, step) solo entra si no hay escapes, pesadez ni dolor.`,
    },
    fuentes: [F.roberts, F.cuerpoCompletoMujeres, F.sueloPelvico, F.pfmt, F.acsm2009],
    evidencia: 'media',
    evidenciaTexto:
      'La fuerza funciona igual en relativo en mujeres y hombres (metaanálisis), y el cuerpo completo 2-3 días basta. El entrenamiento del suelo pélvico mejora su fuerza y los escapes; que la fuerza no lo dañe tiene evidencia limitada.',
    origen: 'propio',
    adaptacion:
      'La selección de ejercicios, la activación del suelo pélvico en el calentamiento, la entrada de la velita en la semana 7 y la regla de impacto gradual son nuestras, a partir de esas fuentes.',
    sigue: ['pierna-gluteo', 'tren-superior', 'cuerpo-completo-intermedio'],
    avisos: [
      'En el calentamiento, 30-60 s de suelo pélvico: aprieta como para cortar el pis 5-10 s y suelta; luego unas rápidas. Exhala al hacer el esfuerzo de cada ejercicio.',
      'Consulta con fisioterapia de suelo pélvico si notas escapes de orina, sensación de bulto o pesadez, o dolor pélvico.',
      'En el embarazo o tras un parto, pide el visto bueno médico antes de empezar.',
    ],
  },
  {
    id: 'bajar-grasa-sin-perder-musculo',
    nombre: 'Bajar grasa sin perder músculo',
    resumen:
      'Fuerza de cuerpo completo 3 días por semana mientras comes en déficit: para que lo que pierdas sea grasa y no músculo.',
    paraQuien: 'Para quien está bajando de peso con dieta y quiere conservar su fuerza y su músculo, sin saltos.',
    lugares: ['casa', 'gimnasio'],
    niveles: ['principiante', 'intermedio'],
    objetivos: ['cuerpo_completo', 'quema'],
    intensidad: 'moderada',
    diasPorSemana: 3,
    diasMinimos: 2,
    semanas: 12,
    minutos: [40, 55],
    implementos: {
      casa: { minimos: [], opcionales: [...CASA_BASICA, 'escalon'] },
      gimnasio: { minimos: [], opcionales: GIM_TODO },
    },
    soloCuerpo: true,
    formato: 'series',
    rodillaMax: 'media',
    sesiones: [
      {
        id: 'A',
        nombre: 'A · Sentadilla y empuje',
        huecos: [
          h(['sentadilla'], 'principal', { enfasis: 'Sentadilla a cajón o silla' }),
          h(['empuje_h'], 'principal', { enfasis: 'Flexiones' }),
          h(['traccion_h', 'traccion_v'], 'principal', { enfasis: 'Remo' }),
          h(['puente'], 'accesorio', { enfasis: 'Glúteo' }),
          h(['empuje_v', 'empuje_h'], 'accesorio', { enfasis: 'Hombro' }),
          h(['antiextension'], 'core', { enfasis: 'Plancha' }),
        ],
      },
      {
        id: 'B',
        nombre: 'B · Bisagra y tracción',
        huecos: [
          h(['bisagra'], 'principal', { enfasis: 'Peso muerto rumano' }),
          h(['traccion_v', 'traccion_h'], 'principal'),
          h(['unilateral', 'sentadilla'], 'principal', { enfasis: 'Subida al escalón' }),
          h(['empuje_h'], 'accesorio'),
          h(['puente', 'abduccion'], 'accesorio'),
          h(['antirrotacion'], 'core', { enfasis: 'Pallof o paseo del granjero con mochila' }),
        ],
      },
    ],
    dosis: { principiante: PRINCIPIANTE, intermedio: INTERMEDIO },
    faseTecnica: { principiante: 2 },
    descargas: [6, 12],
    progresion: {
      tipo: 'doble',
      texto: `${DOBLE} Cada 5-6 semanas, una semana de descarga.`,
    },
    fuentes: [F.glasgow, F.donnelly, F.wewege, F.acsm2009],
    evidencia: 'media',
    evidenciaTexto:
      'Que la fuerza durante una dieta conserve el músculo y la función tiene evidencia alta (metaanálisis). Que funcione igual en casa y sin supervisión solo lo apoya un piloto pequeño.',
    origen: 'adaptado',
    adaptacion:
      'Las dos sesiones, la selección de ejercicios sin saltos y amables con la rodilla, y las descargas son nuestras, siguiendo las dosis de la ACSM (2-3 series de 8-15, a 1-3 repeticiones del fallo).',
    sigue: ['cuerpo-completo-intermedio', 'circuito-quema'],
    avisos: [
      'La báscula la mueve el déficit calórico; este plan cuida que lo perdido sea grasa. Mira el promedio de peso de 7 días y la cintura cada 2 semanas.',
      'Los otros días, caminadora: suma minutos sin cansar las piernas para la fuerza.',
    ],
  },
]

export const programaDe = (id: string): Programa | undefined => PROGRAMAS.find((p) => p.id === id)

export const NOMBRE_OBJETIVO: Record<Objetivo, string> = {
  cuerpo_completo: 'Cuerpo completo',
  pierna_gluteo: 'Pierna y glúteo',
  tren_superior: 'Tren superior',
  core: 'Abdomen y core',
  fuerza: 'Fuerza general',
  quema: 'Quemar calorías (circuito)',
  calistenia: 'Calistenia (flexiones, dominadas, velita)',
  rodilla: 'Rodilla amable',
  preparacion: 'Preparación física',
}

/** Los de preparación física van en su propia sección: no se mezclan con los de fuerza. */
export const esPreparacion = (p: Programa) => p.objetivos[0] === 'preparacion'

export const NOMBRE_NIVEL: Record<NivelPersona, string> = {
  principiante: 'Principiante',
  intermedio: 'Intermedio',
  avanzado: 'Avanzado',
}
