/* Dirección visual "Altimetría" (documentación/motivacion-y-diseno.md §6). */
import { useColorScheme } from 'react-native'

export const CLARO = {
  fondo: '#E9F0F3',
  superficie: '#FFFFFF',
  hundido: '#D7E2E7',
  linea: '#6B818C',
  tinta: '#10262F',
  tinta2: '#455C67',
  accion: '#0B5E73',
  sobreAccion: '#FFFFFF',
  recuperar: '#25754F',
  aviso: '#855700',
  stop: '#C4161C',
  sobreStop: '#FFFFFF',
}
export type Colores = typeof CLARO
export const OSCURO: Colores = {
  fondo: '#0D1E26',
  superficie: '#162C36',
  hundido: '#213C48',
  linea: '#6C8793',
  tinta: '#F1F6F8',
  tinta2: '#A9BEC8',
  accion: '#FFC234',
  sobreAccion: '#10262F',
  recuperar: '#6FD3A2',
  aviso: '#FFD37A',
  stop: '#C4161C',
  sobreStop: '#FFFFFF',
}

export const FUENTE = { texto: 'Archivo_500Medium', fuerte: 'Archivo_700Bold', cifra: 'ArchivoNarrow_700Bold' } as const
export const RADIO = { control: 12, panel: 20 } as const

export const useColores = (): Colores => (useColorScheme() === 'dark' ? OSCURO : CLARO)
