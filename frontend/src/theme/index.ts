import { createContext, useContext } from 'react'

/* Dirección visual "Pista": negro como Apple Fitness, verde lima para la acción (el color del deporte) y cian
   para lo que descansa. Las fotos ponen la vida; la interfaz se queda limpia. */
export const OSCURO = {
  fondo: '#050607',
  superficie: '#16181A',
  hundido: '#24272A',
  linea: '#474D52',
  tinta: '#F5F7F5',
  tinta2: '#A6AEA9',
  accion: '#A6F43C',
  sobreAccion: '#0A1204',
  recuperar: '#2EE6C8',
  aviso: '#FFC94D',
  stop: '#C4161C',
  sobreStop: '#FFFFFF',
  /** Del primero al último, en diagonal. */
  degradado: ['#C6FF3D', '#22D88B'] as [string, string],
  /** Para lo secundario: metas, cuerpo, logros. */
  degradado2: ['#2EC7E6', '#3B82F6'] as [string, string],
  brillo: 'rgba(166, 244, 60, 0.35)',
  /** Contorno tenue de tarjetas y paneles. */
  borde: 'rgba(255, 255, 255, 0.07)',
  /** Contorno de lo que se puede tocar o escribir: 3:1 o más sobre el fondo (WCAG 1.4.11). */
  bordeCampo: '#70787F',
  /** Fondo y borde de «esto eres tú» o «esto es lo importante». */
  resalte: 'rgba(166, 244, 60, 0.10)',
  resalteBorde: 'rgba(166, 244, 60, 0.45)',
  error: '#FF8A80',
  /** Texto y pastillas sobre una foto: siempre claros, en cualquier tema. */
  sobreFoto: '#FFFFFF',
  sobreFoto2: 'rgba(255, 255, 255, 0.88)',
  pastillaFoto: 'rgba(5, 6, 7, 0.55)',
  veloFoto: 'rgba(255, 255, 255, 0.18)',
  /** Detrás de las fotos de ejercicios, que traen fondo blanco. */
  fondoFoto: '#FFFFFF',
  telon: 'rgba(0, 0, 0, 0.6)',
  /** Lo que viste Chadacami: cambia con el color elegido. */
  ropa: { tela: '#A6F43C', sombra: '#5E9A14', banda: '#2EC7E6' },
}
export type Colores = typeof OSCURO
export const CLARO: Colores = {
  fondo: '#F4F4F8',
  superficie: '#FFFFFF',
  hundido: '#E7E7EF',
  linea: '#6E6E85',
  tinta: '#12121C',
  tinta2: '#4D4D63',
  accion: '#3F7D0B',
  sobreAccion: '#FFFFFF',
  recuperar: '#177A52',
  aviso: '#8A5300',
  stop: '#C4161C',
  sobreStop: '#FFFFFF',
  degradado: ['#4D9A0E', '#0F8A5F'],
  degradado2: ['#5B3FD9', '#0E7490'],
  brillo: 'rgba(63, 125, 11, 0.3)',
  borde: 'rgba(18, 18, 28, 0.10)',
  bordeCampo: '#6E6E85',
  resalte: 'rgba(63, 125, 11, 0.10)',
  resalteBorde: 'rgba(63, 125, 11, 0.45)',
  error: '#B3261E',
  sobreFoto: '#FFFFFF',
  sobreFoto2: 'rgba(255, 255, 255, 0.88)',
  pastillaFoto: 'rgba(5, 6, 7, 0.55)',
  veloFoto: 'rgba(255, 255, 255, 0.18)',
  fondoFoto: '#FFFFFF',
  telon: 'rgba(0, 0, 0, 0.6)',
  ropa: OSCURO.ropa,
}

type Par = [string, string]
/** Colores con significado propio: no cambian con el tema, pero viven en un solo sitio. */
export const PALETAS = {
  /** Como los de actividad del reloj; el cuarto es para la distancia. */
  anillos: [
    ['#FA114F', '#FF5C8A'],
    ['#8BE42B', '#C6FF3D'],
    ['#1EC8EF', '#5CF5F5'],
    ['#FF9F0A', '#FFD60A'],
  ] as Par[],
  ayuno: ['#7C5CFF', '#2EC7E6'] as Par,
  ventana: ['#FFC94D', '#FF8A3D'] as Par,
  /** Primer, segundo y tercer lugar, con su tinta encima. */
  medallas: { 1: ['#FFE08A', '#F5B700'], 2: ['#F1F3F8', '#9AA3B5'], 3: ['#FFC9A0', '#C9773A'] } as Record<number, Par>,
  sobreMedalla: '#2A160B',
  arte: {
    caminar: ['#7CFF4F', '#16C784'],
    cuesta: ['#2EC7E6', '#16C784'],
    correr: ['#B8FF2E', '#16C784'],
    tabata: ['#FF5A36', '#FFB020'],
    fuerza: ['#2EC7E6', '#3B82F6'],
    movilidad: ['#8B7CFF', '#2EC7E6'],
    cardio: ['#FFB020', '#FF5A36'],
    meta: ['#16C784', '#2EC7E6'],
  } as Record<'caminar' | 'cuesta' | 'correr' | 'tabata' | 'fuerza' | 'movilidad' | 'cardio' | 'meta', Par>,
}

export const FUENTE = { texto: 'Barlow_500Medium', fuerte: 'Barlow_700Bold', cifra: 'BarlowCondensed_700Bold' } as const
export const RADIO = { mini: 12, control: 16, panel: 24, pastilla: 999 } as const

/** Una sola escala de letra. En una cinta en movimiento, a un metro, nada baja de 13. */
export const TAM = {
  mini: 13,
  nota: 15,
  texto: 17,
  destacado: 20,
  titulo: 26,
  pagina: 34,
  cifraS: 28,
  cifraM: 40,
  cifraL: 56,
  cifraXL: 72,
} as const
export type Tam = keyof typeof TAM | number
export const aTam = (t: Tam): number => (typeof t === 'number' ? t : TAM[t])

export const ESPACIO = { xs: 4, s: 8, m: 12, l: 16, xl: 20, xxl: 24 } as const

/** Los colores que cada persona elige en su perfil. */
export const TEMAS = ['lima', 'azul', 'morado', 'rojo', 'rosado'] as const
export type Tema = (typeof TEMAS)[number]

const conAlfa = (hex: string, a: number) =>
  `rgba(${[1, 3, 5].map((n) => parseInt(hex.slice(n, n + 2), 16)).join(', ')}, ${a})`

/** De un color de acción salen el brillo y los resaltes; los fondos llevan apenas un toque del mismo tono. */
const tema = (
  accion: string,
  sobreAccion: string,
  degradado: Par,
  degradado2: Par,
  [fondo, superficie, hundido]: [string, string, string],
  ropa: Colores['ropa'],
): Colores => ({
  ...OSCURO,
  accion,
  sobreAccion,
  degradado,
  degradado2,
  fondo,
  superficie,
  hundido,
  ropa,
  brillo: conAlfa(accion, 0.35),
  resalte: conAlfa(accion, 0.1),
  resalteBorde: conAlfa(accion, 0.45),
})

export const COLORES: Record<Tema, Colores> = {
  lima: OSCURO,
  azul: tema('#63C6FF', '#03121E', ['#86DCFF', '#3D92FF'], ['#2EE6C8', '#3B82F6'], ['#05070A', '#141A21', '#202A35'], {
    tela: '#4FB4FF',
    sombra: '#1B62A8',
    banda: '#FFFFFF',
  }),
  morado: tema(
    '#BFA5FF',
    '#140A2B',
    ['#D3BFFF', '#9470FF'],
    ['#FF8AC2', '#7C5CFF'],
    ['#07050B', '#1A1622', '#2A2338'],
    { tela: '#A988FF', sombra: '#5B3BB5', banda: '#FFD25C' },
  ),
  rojo: tema('#FF7B6E', '#240504', ['#FFA07E', '#FF5252'], ['#FFC94D', '#FF7A3D'], ['#0A0505', '#1F1616', '#322222'], {
    tela: '#FF5A52',
    sombra: '#A3211C',
    banda: '#FFFFFF',
  }),
  rosado: tema(
    '#FF9CCB',
    '#2B0718',
    ['#FFC0DD', '#FF6FB0'],
    ['#BFA5FF', '#FF6FB0'],
    ['#0A0508', '#1F161B', '#33222B'],
    { tela: '#FF8AC2', sombra: '#B23A77', banda: '#BFA5FF' },
  ),
}

export const esTema = (x: unknown): x is Tema => TEMAS.includes(x as Tema)
export const coloresDe = (x: unknown): Colores => COLORES[esTema(x) ? x : 'lima']

const Contexto = createContext<Colores>(OSCURO)
export const ProveedorColores = Contexto.Provider
export const useColores = (): Colores => useContext(Contexto)
