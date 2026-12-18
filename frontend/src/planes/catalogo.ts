/* El catálogo: cada plan dice de dónde sale, qué tan firme es la evidencia y qué adaptamos. La persona elige el plan
   y su nivel; la app solo marca uno como recomendado cuando la evidencia lo respalda para su objetivo. */
import { leerDosis } from './notacion'
import {
  CUATRO_CUESTA,
  CUESTA_AMABLE,
  DIEZ_POR_UNO,
  DOCE_3_30,
  INTERVALOS_3_3,
  MANTENER_PESO,
  MOCHILA_EN_CUESTA,
  PASEO_COMIDA,
  PRIMEROS_PASOS,
  QUEMAR_GRASA,
  SALUD_OMS,
} from './tablasCaminar'
import { CERO_A_5K, CINCO_K_MEJOR, CORRER_CAMINAR, CUATRO_VO2, DIEZ_K, MEDIA_MARATON } from './tablasCorrer'
import type { Capacidad, DetalleNivel, Fuente, IdPlan, NivelPlan, Plan, Requisito } from './tipos'

export const NIVELES: NivelPlan[] = ['principiante', 'intermedio', 'avanzado']

export const TABLAS: Record<IdPlan, Partial<Record<NivelPlan, string[][]>>> = {
  'primeros-pasos': PRIMEROS_PASOS,
  'cuesta-amable': CUESTA_AMABLE,
  'quemar-grasa': QUEMAR_GRASA,
  'intervalos-3-3': INTERVALOS_3_3,
  '4x4-cuesta': CUATRO_CUESTA,
  '12-3-30': DOCE_3_30,
  'paseo-comida': PASEO_COMIDA,
  'mantener-peso': MANTENER_PESO,
  'salud-oms': SALUD_OMS,
  'cero-a-5k': CERO_A_5K,
  'correr-caminar': CORRER_CAMINAR,
  '5k-mejor': CINCO_K_MEJOR,
  '10k': DIEZ_K,
  'media-maraton': MEDIA_MARATON,
  '4x4-vo2': CUATRO_VO2,
  '10x1-cuesta': DIEZ_POR_UNO,
  'mochila-en-cuesta': MOCHILA_EN_CUESTA,
}

/* Fuentes compartidas. */
const F = {
  donnelly: {
    cita: 'Donnelly JE et al. ACSM Position Stand: actividad física para bajar de peso y no recuperarlo. Med Sci Sports Exerc 2009;41(2):459–471',
    url: 'https://pubmed.ncbi.nlm.nih.gov/19127177/',
    tipo: 'guia',
  },
  jayedi: {
    cita: 'Jayedi A et al. Ejercicio aeróbico y pérdida de peso: metaanálisis dosis-respuesta de 116 ensayos. JAMA Netw Open 2024',
    url: 'https://pubmed.ncbi.nlm.nih.gov/39724371/',
    tipo: 'metaanalisis',
  },
  garber: {
    cita: 'Garber CE et al. ACSM Position Stand: cantidad y calidad del ejercicio. Med Sci Sports Exerc 2011;43(7):1334–1359',
    url: 'https://pubmed.ncbi.nlm.nih.gov/21694556/',
    tipo: 'guia',
  },
  oms: {
    cita: 'Bull FC et al. Directrices de la OMS 2020 sobre actividad física y comportamiento sedentario. Br J Sports Med 2020;54:1451–1462',
    url: 'https://pubmed.ncbi.nlm.nih.gov/33239350/',
    tipo: 'guia',
  },
  ehlen: {
    cita: 'Ehlen KA, Reiser RF, Browning RC. Energética y biomecánica de caminar en cuesta en adultos con obesidad. Med Sci Sports Exerc 2011;43(7):1251–1259',
    url: 'https://pubmed.ncbi.nlm.nih.gov/21200344/',
    tipo: 'ensayo',
  },
  haight: {
    cita: 'Haight DJ et al. Caminar lento en cuesta frente a rápido en llano: cargas en la rodilla en adultos con obesidad. J Orthop Res 2014;32:324–330',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4423394/',
    tipo: 'ensayo',
  },
  wewege: {
    cita: 'Wewege M et al. Intervalos frente a continuo moderado en la composición corporal con sobrepeso u obesidad: metaanálisis. Obes Rev 2017;18:635–646',
    url: 'https://pubmed.ncbi.nlm.nih.gov/28401638/',
    tipo: 'metaanalisis',
  },
  riebe: {
    cita: 'Riebe D et al. Cribado previo al ejercicio del ACSM. Med Sci Sports Exerc 2015;47(11):2473–2479',
    url: 'https://pubmed.ncbi.nlm.nih.gov/26473759/',
    tipo: 'guia',
  },
  frandsen: {
    cita: 'Frandsen JSB et al. Picos de distancia por sesión y lesiones por sobrecarga en 5.205 corredores. Br J Sports Med 2025;59:1203–1210',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12421110/',
    tipo: 'ensayo',
  },
  daniels: {
    cita: 'Daniels J. Daniels’ Running Formula (zonas E, T e I). Human Kinetics',
    url: 'https://us.humankinetics.com/products/daniels-running-formula-4th-edition',
    tipo: 'convencion',
  },
  higdon: {
    cita: 'Hal Higdon, programas de 5K, 10K y media maratón (estructura general; las tablas son nuestras)',
    url: 'https://www.halhigdon.com/training/',
    tipo: 'convencion',
  },
} satisfies Record<string, Fuente>

type Ficha = Omit<Plan, 'porNivel' | 'niveles' | 'semanas' | 'sesionesPorSemana' | 'minutos' | 'ciclo'> & {
  requisitos?: Partial<Record<NivelPlan, Requisito>>
  ciclo?: boolean
}

const caminar30: Requisito = {
  texto: 'Caminar 30 minutos seguidos sin molestias.',
  chequeo: { actividad: 'caminar', minutosSeguidos: 30 },
}
const correr30: Requisito = {
  texto: 'Correr 30 minutos seguidos, unas 3 veces por semana.',
  chequeo: { actividad: 'correr', minutosSeguidos: 30, vecesPorSemana: 3 },
}
const AVISO_INTENSO =
  'Es intenso. Si tienes una enfermedad del corazón, metabólica o renal, o síntomas al esforzarte, pide antes el visto bueno de tu médico.'

const FICHAS: Ficha[] = [
  {
    id: 'primeros-pasos',
    nombre: 'Primeros pasos',
    resumen: 'De 5 a 30 minutos de caminata rápida en 12 semanas, para empezar desde cero.',
    objetivos: ['salud', 'peso'],
    tipo: 'caminar',
    queEsperar:
      'Caminar 30 minutos seguidos a paso vivo, 5 días por semana: los 150 minutos que recomienda la OMS. El cambio de peso, si lo buscas, depende sobre todo de la comida.',
    requisitos: {},
    intensidad: 'moderada',
    fuentes: [
      {
        cita: 'NHLBI. Your Guide to Physical Activity and Your Heart (2006), programa de caminata de 12 semanas, p. 27',
        url: 'https://www.nhlbi.nih.gov/resources/your-guide-physical-activity-and-your-heart',
        tipo: 'programa',
      },
      F.garber,
    ],
    evidencia: 'media',
    origen: 'publicado',
    adaptacion:
      'Los minutos y los 5 días por semana son los del NHLBI. Añadimos la velocidad de cinta según tu nivel, sexo y estatura. No es el folleto del NHLBI ni está avalado por él.',
    atribucion:
      'Source: National Heart, Lung, and Blood Institute; National Institutes of Health; U.S. Department of Health and Human Services.',
    descargas: [],
    calentar: 'corto',
  },
  {
    id: 'cuesta-amable',
    nombre: 'Cuesta amable',
    resumen: 'Caminar despacio en cuesta: buen trabajo con menos carga en las rodillas.',
    objetivos: ['peso', 'salud'],
    tipo: 'caminar',
    queEsperar:
      'Más minutos y más cuesta con el mismo esfuerzo. Caminar despacio en cuesta reduce la carga en la rodilla frente a caminar rápido en llano, con un estímulo parecido.',
    requisitos: { intermedio: caminar30 },
    intensidad: 'moderada',
    fuentes: [F.ehlen, F.haight, F.garber],
    evidencia: 'media',
    origen: 'adaptado',
    adaptacion:
      'Los estudios midieron cargas y gasto en sesiones sueltas, no un plan. La progresión de 12 semanas es nuestra: sube primero la cuesta y después la velocidad, una cosa por semana.',
    aviso: 'No te sujetes a los pasamanos: falsea el esfuerzo. La cuesta alta carga pantorrillas y tendón de Aquiles.',
    descargas: [4, 8],
    calentar: 'corto',
  },
  {
    id: 'quemar-grasa',
    nombre: 'Quemar grasa caminando',
    resumen: 'De 150 a 250–300 minutos por semana en 16 semanas, como pide el ACSM para bajar de peso.',
    objetivos: ['peso'],
    tipo: 'caminar',
    queEsperar:
      'Con más de 250 minutos por semana la pérdida de peso es clínicamente relevante, sobre todo si se acompaña de dieta. Solo con ejercicio, la pérdida suele ser modesta: unos 0,5 kg por cada 30 minutos semanales.',
    requisitos: { principiante: caminar30, intermedio: caminar30, avanzado: caminar30 },
    intensidad: 'moderada',
    fuentes: [F.donnelly, F.jayedi],
    evidencia: 'alta',
    origen: 'adaptado',
    adaptacion:
      'El volumen y la intensidad salen del ACSM (empezar en ~150 min y subir a 250–300; 40–59 % de la FC de reserva). La tabla semana a semana es nuestra, con una semana más suave cada cuatro.',
    descargas: [4, 8, 12],
    calentar: 'corto',
  },
  {
    id: 'intervalos-3-3',
    nombre: 'Intervalos 3+3',
    resumen: '3 minutos rápido y 3 lento, cinco veces: la caminata por intervalos de la Universidad de Shinshu.',
    objetivos: ['salud', 'vo2'],
    tipo: 'caminar',
    queEsperar:
      'En el ensayo, más capacidad aeróbica (+9 %), más fuerza de piernas y algo menos de presión arterial que caminar seguido. La mejora crece hasta unos 50–60 minutos rápidos por semana.',
    requisitos: {},
    intensidad: 'moderada',
    fuentes: [
      {
        cita: 'Nemoto K et al. Caminata por intervalos de alta intensidad en personas de mediana y mayor edad. Mayo Clin Proc 2007;82(7):803–811',
        url: 'https://pubmed.ncbi.nlm.nih.gov/17605959/',
        tipo: 'ensayo',
      },
      {
        cita: 'Masuki S et al. Caminata por intervalos: efectos en 5 años y dosis-respuesta. Mayo Clin Proc 2019;94(12):2415–2426',
        url: 'https://pubmed.ncbi.nlm.nih.gov/31477320/',
        tipo: 'ensayo',
      },
    ],
    evidencia: 'media',
    origen: 'adaptado',
    adaptacion:
      'El protocolo (5 × 3 + 3 min, 4 días por semana) es el publicado. Nosotros empezamos con 3 series y llegamos a 5 en la semana 5, y en la cinta el tramo rápido lleva algo de cuesta en lugar de trotar.',
    descargas: [],
    calentar: 'corto',
  },
  {
    id: '4x4-cuesta',
    nombre: '4×4 en cuesta',
    resumen: '4 tramos de 4 minutos fuertes caminando en cuesta, 3 veces por semana.',
    objetivos: ['vo2', 'peso'],
    tipo: 'caminar',
    queEsperar:
      'Más capacidad aeróbica que caminar seguido en el mismo tiempo. Para la grasa corporal, los intervalos y el continuo empatan: este plan ahorra tiempo, no quema más.',
    requisitos: { intermedio: caminar30, avanzado: caminar30 },
    intensidad: 'vigorosa',
    fuentes: [
      {
        cita: 'Schjerve IE et al. Entrenamiento aeróbico por intervalos y de fuerza en adultos con obesidad. Clin Sci 2008;115:283–293',
        url: 'https://pubmed.ncbi.nlm.nih.gov/18338980/',
        tipo: 'ensayo',
      },
      F.wewege,
      F.riebe,
    ],
    evidencia: 'media',
    origen: 'adaptado',
    adaptacion:
      'El protocolo (4 × 4 min al 85–95 % de la FC máxima en cuesta, 3 min activos) es el publicado. Empezamos con 2 o 3 series y ponemos la cuesta según tu nivel y el tope de esfuerzo.',
    aviso: AVISO_INTENSO,
    descargas: [],
    calentar: 'largo',
  },
  {
    id: '12-3-30',
    nombre: '12-3-30 progresivo',
    resumen: '30 minutos al 12 % a unos 4,8 km/h, al que se llega en 8 semanas.',
    objetivos: ['peso'],
    tipo: 'caminar',
    queEsperar:
      'Gasto alto sin correr. Solo hay un estudio de una sesión con 14 jóvenes activos: usó más grasa durante el ejercicio, pero eso no equivale a perder más grasa corporal. Nadie ha medido su efecto en el peso.',
    requisitos: { intermedio: caminar30, avanzado: caminar30 },
    intensidad: 'vigorosa',
    fuentes: [
      {
        cita: 'Wong MWH et al. 12-3-30 frente a correr al propio ritmo: respuesta aguda. Int J Exerc Sci 2025;18(6):56–64',
        url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11798546/',
        tipo: 'ensayo',
      },
      F.garber,
    ],
    evidencia: 'baja',
    origen: 'adaptado',
    adaptacion:
      'El 12-3-30 nació en redes sociales. La llegada gradual a 12 % es nuestra, y la velocidad baja si pasas del tope de tu nivel.',
    aviso: `${AVISO_INTENSO} Carga mucho pantorrillas y tendón de Aquiles; no te sujetes.`,
    descargas: [],
    calentar: 'corto',
  },
  {
    id: 'paseo-comida',
    nombre: 'Paseo después de comer',
    resumen: '10 a 15 minutos suaves justo después de comer.',
    objetivos: ['glucosa'],
    tipo: 'caminar',
    queEsperar:
      'Baja el pico de azúcar después de comer frente a quedarse sentado. Es un efecto del momento sobre la glucosa, no sobre el peso.',
    requisitos: {},
    intensidad: 'ligera',
    fuentes: [
      {
        cita: 'Buffey AJ et al. Interrumpir el tiempo sentado con caminatas ligeras: biomarcadores cardiometabólicos. Sports Med 2022;52(8):1765–1787',
        url: 'https://pubmed.ncbi.nlm.nih.gov/35147898/',
        tipo: 'metaanalisis',
      },
    ],
    evidencia: 'media',
    origen: 'adaptado',
    adaptacion:
      'Los estudios usan de 2 a 15 minutos tras cada comida. Aquí es una sesión al día, tras la comida principal, y se repite cada 4 semanas.',
    descargas: [],
    ciclo: true,
    calentar: 'ninguno',
  },
  {
    id: 'mantener-peso',
    nombre: 'Mantener lo perdido',
    resumen: 'Unos 275 minutos por semana para no recuperar el peso perdido.',
    objetivos: ['mantener'],
    tipo: 'caminar',
    queEsperar:
      'Quienes mantienen una pérdida de peso importante suelen hacer más de 250 minutos por semana. Se repite cada 4 semanas, sin fecha de fin.',
    requisitos: { intermedio: caminar30, avanzado: caminar30 },
    intensidad: 'moderada',
    fuentes: [
      F.donnelly,
      {
        cita: 'Jakicic JM et al. Ejercicio y mantenimiento de la pérdida de peso a 24 meses. Arch Intern Med 2008;168(14):1550–1559',
        url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2829743/',
        tipo: 'ensayo',
      },
    ],
    evidencia: 'media',
    origen: 'adaptado',
    adaptacion:
      'El volumen (más de 250 min, ~275 en el seguimiento de Jakicic) es el publicado. El reparto entre continuo, intervalos y cuesta es nuestro.',
    descargas: [],
    ciclo: true,
    calentar: 'corto',
  },
  {
    id: 'salud-oms',
    nombre: 'Salud base OMS',
    resumen: '150 a 300 minutos moderados por semana, o su equivalente con tramos más intensos.',
    objetivos: ['salud'],
    tipo: 'caminar',
    queEsperar:
      'Cumplir la recomendación de la OMS. Suma 2 días de fuerza fuera de la cinta. Se repite cada 4 semanas.',
    requisitos: { intermedio: caminar30, avanzado: caminar30 },
    intensidad: 'moderada',
    fuentes: [F.oms, F.garber],
    evidencia: 'alta',
    origen: 'adaptado',
    adaptacion:
      'La OMS da minutos por semana, no sesiones. El reparto en 5 sesiones (o 3 moderadas y 2 más intensas) es nuestro.',
    descargas: [],
    ciclo: true,
    calentar: 'corto',
  },
  {
    id: 'cero-a-5k',
    nombre: 'De cero a 5 km',
    resumen: 'De caminar a correr 30 minutos seguidos en 9 semanas, 3 sesiones por semana.',
    objetivos: ['empezar_a_correr', 'cinco_k'],
    tipo: 'correr',
    queEsperar:
      'Correr 30 minutos seguidos. Según tu ritmo, son unos 3,5 a 5 km. Repetir semanas es normal: puedes tardar más de 9.',
    requisitos: {},
    intensidad: 'moderada',
    fuentes: [
      {
        cita: 'Basado en el programa Couch to 5K del NHS (Reino Unido), plan de 9 semanas. Couch to 5K es marca de su titular',
        url: 'https://www.nhs.uk/better-health/get-active/get-running-with-couch-to-5k/couch-to-5k-running-plan/',
        tipo: 'programa',
      },
      F.frandsen,
    ],
    evidencia: 'media',
    origen: 'adaptado',
    adaptacion:
      'Tomamos solo la secuencia de minutos corriendo y caminando de cada semana, con nombre y textos propios. Añadimos las velocidades de cinta según tu nivel y sexo, y la opción de repetir la semana. No está avalado por el NHS.',
    descargas: [],
    calentar: 'corto',
  },
  {
    id: 'correr-caminar',
    nombre: 'Correr y caminar alternando',
    resumen: 'Tramos corriendo con pausas de 30 segundos caminando, que se alargan cada semana.',
    objetivos: ['empezar_a_correr', 'cinco_k', 'diez_k'],
    tipo: 'correr',
    queEsperar:
      'Correr más tiempo con menos fatiga gracias a las pausas. No hay ensayos que muestren menos lesiones con este método: es una forma cómoda de sumar minutos.',
    requisitos: {
      intermedio: { texto: 'Correr 20 minutos seguidos.', chequeo: { actividad: 'correr', minutosSeguidos: 20 } },
    },
    intensidad: 'moderada',
    fuentes: [
      {
        cita: 'Galloway J. Método Run Walk Run® (pausas de 30 s caminando)',
        url: 'https://www.jeffgalloway.com/training/run-walk/',
        tipo: 'convencion',
      },
      F.frandsen,
    ],
    evidencia: 'baja',
    origen: 'propio',
    adaptacion:
      'De Galloway tomamos solo la idea de las pausas cortas caminando. La tabla es nuestra; la sesión sube cerca de un 10 % por semana.',
    descargas: [4],
    calentar: 'corto',
  },
  {
    id: '5k-mejor',
    nombre: '5 km mejor',
    resumen: 'Para bajar tu tiempo en 5 km con una o dos sesiones de calidad por semana.',
    objetivos: ['cinco_k'],
    tipo: 'correr',
    queEsperar:
      'Puede ayudarte a bajar el tiempo o a hacerlo con menos esfuerzo. La semana 8 termina con una prueba de 5 km para medir tu ritmo.',
    requisitos: { intermedio: correr30, avanzado: correr30 },
    intensidad: 'vigorosa',
    fuentes: [F.daniels, F.higdon, F.frandsen],
    evidencia: 'baja',
    origen: 'propio',
    adaptacion:
      'Ritmos de las zonas de Daniels sobre tu ritmo de 5 km y estructura de 8 semanas como la de los planes clásicos. Las tablas son nuestras.',
    aviso: AVISO_INTENSO,
    descargas: [4],
    calentar: 'largo',
  },
  {
    id: '10k',
    nombre: '10 km',
    resumen: 'De 30 a unos 50–70 minutos corriendo en 8 semanas.',
    objetivos: ['diez_k'],
    tipo: 'correr',
    queEsperar:
      'Correr unos 50 minutos seguidos (principiante) o 70 (intermedio). Con eso muchas personas completan 10 km; a ritmo suave puede quedar algo corto.',
    requisitos: { principiante: correr30, intermedio: correr30 },
    intensidad: 'vigorosa',
    fuentes: [F.higdon, F.daniels, F.frandsen],
    evidencia: 'baja',
    origen: 'propio',
    adaptacion:
      'Semanas, días y tirada larga como en los planes clásicos de 10 km, pasados a minutos. La larga sube como mucho ~10 % por semana. Las tablas son nuestras.',
    aviso: AVISO_INTENSO,
    descargas: [4, 8],
    calentar: 'corto',
  },
  {
    id: 'media-maraton',
    nombre: 'Media maratón',
    resumen: '12 semanas, 4 carreras por semana; la sesión larga llega a 1 h 40 o 2 h.',
    objetivos: ['media'],
    tipo: 'correr',
    queEsperar:
      'Prepararte para 21 km. Las sesiones largas en cinta piden agua, ventilación y paciencia; puedes hacer algunas al aire libre.',
    requisitos: {
      principiante: {
        texto: 'Correr unos 5 km (30–40 min) 3 o 4 veces por semana.',
        chequeo: { actividad: 'correr', minutosSeguidos: 35, vecesPorSemana: 3 },
      },
      intermedio: {
        texto: 'Correr 45 minutos seguidos, 4 veces por semana.',
        chequeo: { actividad: 'correr', minutosSeguidos: 45, vecesPorSemana: 4 },
      },
    },
    intensidad: 'vigorosa',
    fuentes: [F.higdon, F.daniels, F.frandsen],
    evidencia: 'baja',
    origen: 'propio',
    adaptacion:
      'Estructura de 12 semanas con 4 carreras como en los planes clásicos de media maratón, en minutos y con la larga subiendo ~10 % por semana. Las tablas son nuestras.',
    aviso: `${AVISO_INTENSO} En sesiones de más de una hora, bebe agua y ventila la habitación.`,
    descargas: [4, 8],
    calentar: 'corto',
  },
  {
    id: '4x4-vo2',
    nombre: '4×4 para tu capacidad',
    resumen: '4 tramos de 4 minutos fuertes corriendo, con 3 minutos suaves entre ellos.',
    objetivos: ['vo2'],
    tipo: 'correr',
    queEsperar:
      'En el ensayo, el consumo máximo de oxígeno subió más (~7 %) que con trabajo continuo del mismo total, en 8 semanas.',
    requisitos: { intermedio: correr30, avanzado: correr30 },
    intensidad: 'vigorosa',
    fuentes: [
      {
        cita: 'Helgerud J et al. Los intervalos aeróbicos de alta intensidad mejoran el VO2máx más que el entrenamiento moderado. Med Sci Sports Exerc 2007;39(4):665–671',
        url: 'https://pubmed.ncbi.nlm.nih.gov/17414804/',
        tipo: 'ensayo',
      },
      {
        cita: 'Stensvold D et al. Generation 100: 4×4 dos veces por semana en personas mayores. BMJ 2020;371:m3485',
        url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7539760/',
        tipo: 'ensayo',
      },
      F.riebe,
    ],
    evidencia: 'media',
    origen: 'adaptado',
    adaptacion:
      'El protocolo (4 × 4 min al 90–95 % de la FC máxima, 3 min al 70 %, 3 por semana, 8 semanas) es el publicado; el nivel intermedio hace 2 por semana, como Generation 100. Las velocidades salen de tu ritmo de 5 km.',
    aviso: AVISO_INTENSO,
    descargas: [],
    calentar: 'largo',
  },
  {
    id: '10x1-cuesta',
    nombre: '10×1 en cuesta',
    resumen: 'Un minuto fuerte caminando en cuesta y uno suave, hasta 10 veces: unos 25 minutos en total.',
    objetivos: ['vo2', 'peso'],
    tipo: 'caminar',
    queEsperar:
      'Con poco tiempo, mejoras de capacidad aeróbica parecidas a las del ejercicio continuo más largo. No quema más grasa que caminar seguido: ahorra tiempo.',
    requisitos: { intermedio: caminar30, avanzado: caminar30 },
    intensidad: 'vigorosa',
    fuentes: [
      {
        cita: 'Gibala MJ, Little JP, MacDonald MJ, Hawley JA. Adaptaciones fisiológicas al entrenamiento por intervalos de bajo volumen y alta intensidad. J Physiol 2012;590(5):1077–1084',
        url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3381816/',
        tipo: 'revision',
      },
      F.ehlen,
      F.riebe,
    ],
    evidencia: 'media',
    origen: 'adaptado',
    adaptacion:
      'El protocolo publicado es en bicicleta (10 × 60 s al ~90 % de la FC máxima, 60 s suaves). Aquí el minuto fuerte es caminar rápido en cuesta, para no correr con rodillas delicadas. Empezamos con 6 repeticiones y llegamos a 10 en la semana 5.',
    aviso: `${AVISO_INTENSO} Nunca en días seguidos.`,
    descargas: [],
    calentar: 'corto',
  },
  {
    id: 'mochila-en-cuesta',
    nombre: 'Mochila en cuesta',
    resumen: 'Caminar con una mochila con peso en cuesta moderada: más gasto y fuerza sin correr.',
    objetivos: ['peso', 'salud'],
    tipo: 'caminar',
    queEsperar:
      'Más aguante cargando peso y más gasto que caminar sin carga. Es la marcha con mochila de la preparación militar, en versión casera y de bajo impacto.',
    requisitos: { principiante: caminar30, intermedio: caminar30 },
    intensidad: 'moderada',
    fuentes: [
      {
        cita: 'Knapik JJ et al. Marcha con carga: efectos de la frecuencia de entrenamiento en un programa progresivo. Mil Med 2004;169(1):45–56',
        url: 'https://academic.oup.com/milmed/article/169/1/45/4831716',
        tipo: 'ensayo',
      },
      {
        cita: 'Army Public Health Center. Lesiones por marcha con carga: prevención (hoja informativa)',
        url: 'https://ph.health.mil/PHC%20Resource%20Library/cphe-ip-road-marching-injuries.pdf',
        tipo: 'guia',
      },
      F.ehlen,
    ],
    evidencia: 'media',
    origen: 'adaptado',
    adaptacion:
      'La regla de subir minutos y carga en semanas distintas, un 10 % cada vez, es de la hoja del Army Public Health; la frecuencia baja (1–2 por semana) sale de Knapik 2004. Los minutos y la cuesta de cada semana son nuestros. Empieza con una carga de alrededor del 5–10 % de tu peso (cifra orientativa).',
    aviso:
      'Mochila ajustada y con el peso alto en la espalda (libros o botellas bien sujetos). Para si duele la rodilla o la espalda. No te sujetes a los pasamanos.',
    descargas: [4, 8],
    calentar: 'corto',
  },
]

const MIN_PRUEBA_5K = 31.5
const fijosDe = (calentar: Plan['calentar']): number => ({ corto: 10, largo: 15, ninguno: 0 })[calentar]

const minutosDe = (texto: string, calentar: Plan['calentar']): number => {
  const { prueba5k, veces, bloques } = leerDosis(texto)
  return fijosDe(calentar) + (prueba5k ? MIN_PRUEBA_5K : veces * bloques.reduce((t, b) => t + b.min, 0))
}

const opcionales = (semana: string[]) => semana.filter((s) => s.startsWith('?')).length

const detalle = (tabla: string[][], ficha: Ficha, nivel: NivelPlan): DetalleNivel => {
  const obligatorias = tabla.flat().filter((s) => !s.startsWith('?'))
  const minutos = obligatorias.map((s) => minutosDe(s, ficha.calentar))
  return {
    sesionesPorSemana: tabla[0].length - opcionales(tabla[0]),
    sesionesOpcionales: Math.max(...tabla.map(opcionales)),
    minutos: [Math.round(Math.min(...minutos)), Math.round(Math.max(...minutos))],
    requisito: ficha.requisitos?.[nivel] ?? null,
  }
}

const completar = (ficha: Ficha): Plan => {
  const { requisitos: _, ...resto } = ficha
  const tablas = TABLAS[ficha.id]
  const niveles = NIVELES.filter((n) => tablas[n])
  const porNivel = Object.fromEntries(niveles.map((n) => [n, detalle(tablas[n]!, ficha, n)]))
  const todos = Object.values(porNivel)
  return {
    ...resto,
    niveles,
    porNivel,
    semanas: tablas[niveles[0]]!.length,
    sesionesPorSemana: [
      Math.min(...todos.map((d) => d.sesionesPorSemana)),
      Math.max(...todos.map((d) => d.sesionesPorSemana)),
    ],
    minutos: [Math.min(...todos.map((d) => d.minutos[0])), Math.max(...todos.map((d) => d.minutos[1]))],
    ciclo: !!ficha.ciclo,
  }
}

export const PLANES: Plan[] = FICHAS.map(completar)

export const esIdPlan = (id: unknown): id is IdPlan => typeof id === 'string' && PLANES.some((p) => p.id === id)

export const planDe = (id: IdPlan): Plan => {
  const plan = PLANES.find((p) => p.id === id)
  if (!plan) throw new RangeError(`No existe el plan ${String(id)}`)
  return plan
}

/** Semana dentro de la tabla: los planes de ciclo dan la vuelta, los demás terminan. */
export const filaDe = (id: IdPlan, semana: number): number => {
  const plan = planDe(id)
  if (!Number.isInteger(semana) || semana < 1 || (!plan.ciclo && semana > plan.semanas)) {
    throw new RangeError(`El plan ${id} no tiene semana ${semana}`)
  }
  return (semana - 1) % plan.semanas
}

export const tablaDe = (id: IdPlan, nivel: NivelPlan): string[][] => {
  const tabla = TABLAS[id][nivel]
  if (!tabla) throw new RangeError(`El plan ${id} no tiene nivel ${nivel}`)
  return tabla
}

export const esDescarga = (id: IdPlan, semana: number): boolean => planDe(id).descargas.includes(filaDe(id, semana) + 1)

/** null si no se sabe: la persona no lo ha dicho. */
export const cumpleRequisito = (r: Requisito | null, c: Capacidad): boolean | null => {
  if (!r?.chequeo) return true
  const { actividad, minutosSeguidos, vecesPorSemana } = r.chequeo
  const minutos = actividad === 'caminar' ? (c.caminarMin ?? c.correrMin) : c.correrMin
  if (minutos === undefined) return null
  if (minutos < minutosSeguidos) return false
  if (vecesPorSemana === undefined) return true
  return c.vecesPorSemana === undefined ? null : c.vecesPorSemana >= vecesPorSemana
}
