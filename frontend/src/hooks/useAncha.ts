import { useWindowDimensions } from 'react-native'

/** Desde aquí caben dos columnas: la tablet acostada. */
const ANCHA = 900
export const useAncha = () => useWindowDimensions().width >= ANCHA
