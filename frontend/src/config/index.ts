/** Preguntas de salud a la vista desde el principio. Apagadas, se dan por sanas y se pueden abrir a mano.
 *  Para encenderlas: EXPO_PUBLIC_PREGUNTAS_DE_SALUD=si al construir la web. */
export const PREGUNTAS_DE_SALUD = process.env.EXPO_PUBLIC_PREGUNTAS_DE_SALUD === 'si'

/** Consejos de salud, avisos médicos y "en qué se basa" cada plan. Para compartir la app con otras personas.
 *  Apagados, la app queda más limpia para uso en casa. Para encenderlos: EXPO_PUBLIC_CONSEJOS=si al construir. */
export const conConsejos = (): boolean => process.env.EXPO_PUBLIC_CONSEJOS === 'si'

interface Lugar {
  protocol: string
  hostname: string
}

const PUERTO_LOCAL = 8961
const PUERTO_CASA = 7061

/** En el propio PC habla con el gateway directo; desde la casa, por Tailscale, en el puerto vecino al de la web. */
export const urlApi = (lugar: Lugar | undefined, fijada = process.env.EXPO_PUBLIC_API_URL): string => {
  if (fijada) return fijada.replace(/\/$/, '')
  if (lugar?.protocol === 'https:') return `https://${lugar.hostname}:${PUERTO_CASA}`
  return `http://${lugar?.hostname ?? 'localhost'}:${PUERTO_LOCAL}`
}
