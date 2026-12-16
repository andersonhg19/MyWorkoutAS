/* Chrome en Android avisa una sola vez, al cargar, que la web se puede instalar. Se guarda ese aviso
   para ofrecer el botón "Instalar" cuando la persona entre a la guía. */

interface AvisoInstalar extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let guardado: AvisoInstalar | null = null
const oyentes = new Set<(si: boolean) => void>()

export const recibirAviso = (e: Event): void => {
  e.preventDefault()
  guardado = e as AvisoInstalar
  oyentes.forEach((f) => f(true))
}

if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('beforeinstallprompt', recibirAviso)
}

export const sePuedeInstalar = (): boolean => guardado !== null

export const alPoderInstalar = (f: (si: boolean) => void): (() => void) => {
  oyentes.add(f)
  return () => oyentes.delete(f)
}

/** Abre el cuadro de Chrome. true si la persona aceptó. */
export const instalar = async (): Promise<boolean> => {
  if (!guardado) return false
  const aviso = guardado
  guardado = null
  await aviso.prompt()
  return (await aviso.userChoice).outcome === 'accepted'
}

export type Sistema = 'iphone' | 'android' | 'otro'
export const sistema = (ua: string = globalThis.navigator?.userAgent ?? ''): Sistema =>
  /iPhone|iPad|iPod/.test(ua) ? 'iphone' : /Android/.test(ua) ? 'android' : 'otro'

/** Bluefy abre una dirección con su esquema propio: así el ícono del atajo abre la app ya con Bluetooth. */
export const enlaceBluefy = (origen: string): string => `bluefy://open?url=${encodeURIComponent(`${origen}/`)}`
