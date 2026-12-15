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
