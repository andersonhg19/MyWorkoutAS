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
  brillo: 'rgba(190, 18, 60, 0.3)',
}

export const FUENTE = { texto: 'Barlow_500Medium', fuerte: 'Barlow_700Bold', cifra: 'BarlowCondensed_700Bold' } as const
export const RADIO = { control: 16, panel: 24, pastilla: 999 } as const

/** Siempre el oscuro: es el estilo de la app. El claro queda listo para una opción futura. */
export const useColores = (): Colores => OSCURO
