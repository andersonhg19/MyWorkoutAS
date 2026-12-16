/* Dirección visual "Fuego": fondo casi negro, degradado naranja→fucsia para la energía y menta para lo que descansa. */
export const OSCURO = {
  fondo: '#0A0A12',
  superficie: '#15151F',
  hundido: '#23232F',
  linea: '#4A4A5E',
  tinta: '#F5F5FA',
  tinta2: '#A9A9BF',
  accion: '#FF7A2E',
  sobreAccion: '#0A0A12',
  recuperar: '#2EE6A6',
  aviso: '#FFC94D',
  stop: '#C4161C',
  sobreStop: '#FFFFFF',
  /** Del primero al último, en diagonal. */
  degradado: ['#FF8A00', '#FF2E63'] as [string, string],
  /** Para lo secundario: metas, cuerpo, logros. */
  degradado2: ['#7C5CFF', '#2EC7E6'] as [string, string],
  brillo: 'rgba(255, 70, 90, 0.45)',
}
export type Colores = typeof OSCURO
export const CLARO: Colores = {
  fondo: '#F4F4F8',
  superficie: '#FFFFFF',
  hundido: '#E7E7EF',
  linea: '#6E6E85',
  tinta: '#12121C',
  tinta2: '#4D4D63',
  accion: '#C2410C',
  sobreAccion: '#FFFFFF',
  recuperar: '#177A52',
  aviso: '#8A5300',
  stop: '#C4161C',
  sobreStop: '#FFFFFF',
  degradado: ['#C2410C', '#BE123C'],
  degradado2: ['#5B3FD9', '#0E7490'],
  brillo: 'rgba(190, 18, 60, 0.3)',
}

export const FUENTE = { texto: 'Barlow_500Medium', fuerte: 'Barlow_700Bold', cifra: 'BarlowCondensed_700Bold' } as const
export const RADIO = { control: 16, panel: 24, pastilla: 999 } as const

/** Siempre el oscuro: es el estilo de la app. El claro queda listo para una opción futura. */
export const useColores = (): Colores => OSCURO
