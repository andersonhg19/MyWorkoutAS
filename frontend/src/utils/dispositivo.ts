/* Pantalla encendida, voz y pitido. Todo es "si se puede": nunca rompe un entreno. */
interface Bluefy {
  setScreenDimEnabled?: (activo: boolean) => void
}

/** El navegador suelta el bloqueo al ocultar la página: se pide de nuevo al volver. */
export const mantenerPantalla = (): (() => void) => {
  let bloqueo: WakeLockSentinel | null = null
  let activo = true
  const pedir = async () => {
    try {
      if (activo && document.visibilityState === 'visible') bloqueo = await navigator.wakeLock.request('screen')
    } catch {
      /* navegador sin Wake Lock */
    }
  }
  const bluefy = navigator.bluetooth as unknown as Bluefy | undefined
  bluefy?.setScreenDimEnabled?.(false)
  void pedir()
  document.addEventListener('visibilitychange', pedir)
  return () => {
    activo = false
    document.removeEventListener('visibilitychange', pedir)
    bluefy?.setScreenDimEnabled?.(true)
    void bloqueo?.release().catch(() => undefined)
  }
}

export const decir = (texto: string) => {
  try {
    const f = new SpeechSynthesisUtterance(texto)
    f.lang = 'es-CO'
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(f)
  } catch {
    /* sin voz */
  }
}

let audio: AudioContext | null = null
export const pitar = (agudo = false) => {
  try {
    audio ??= new AudioContext()
    const o = audio.createOscillator()
    const g = audio.createGain()
    o.frequency.value = agudo ? 1175 : 784
    g.gain.value = 0.15
    o.connect(g).connect(audio.destination)
    o.start()
    o.stop(audio.currentTime + (agudo ? 0.3 : 0.12))
  } catch {
    /* sin audio */
  }
}

/** Un toque corto en la mano al lograr algo. En iPhone no existe y no pasa nada. */
export const vibrar = (ms = 15) => {
  try {
    navigator.vibrate?.(ms)
  } catch {
    /* sin vibración */
  }
}

/** Guarda un texto como archivo. false si el navegador no deja descargar. */
export const descargar = (nombre: string, texto: string): boolean => {
  try {
    const url = URL.createObjectURL(new Blob([texto], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = nombre
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
    return true
  } catch {
    return false
  }
}

/** El menú de compartir del teléfono; si no existe, copia. */
export const compartir = async (texto: string): Promise<'compartido' | 'copiado' | 'no'> => {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ text: texto })
      return 'compartido'
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') return 'no'
    }
  }
  return (await copiar(texto)) ? 'copiado' : 'no'
}

export const copiar = async (texto: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(texto)
    return true
  } catch {
    return false
  }
}

/** null si la persona cierra el selector sin elegir. */
export const elegirArchivo = (acepta: string): Promise<{ nombre: string; texto: string } | null> =>
  new Promise((resolve, reject) => {
    const campo = document.createElement('input')
    campo.type = 'file'
    campo.accept = acepta
    campo.oncancel = () => resolve(null)
    campo.onchange = () => {
      const archivo = campo.files?.[0]
      if (!archivo) return resolve(null)
      archivo.text().then((texto) => resolve({ nombre: archivo.name, texto }), reject)
    }
    campo.click()
  })

const LADO_MAX = 1280
const TOPE_BYTES = 950_000

/** Medidas finales para que el lado mayor no pase de `max`, sin agrandar. */
export const reducir = (ancho: number, alto: number, max = LADO_MAX): { ancho: number; alto: number } => {
  const f = Math.min(1, max / Math.max(ancho, alto))
  return { ancho: Math.round(ancho * f), alto: Math.round(alto * f) }
}

/**
 * Elige una foto y la achica en el propio teléfono: JPEG de 1280 px como mucho y menos de 1 MB.
 * Así la foto original, con su ubicación y datos de la cámara, nunca sale del aparato.
 */
export const elegirFoto = (): Promise<string | null> =>
  new Promise((resolve, reject) => {
    const campo = document.createElement('input')
    campo.type = 'file'
    campo.accept = 'image/*'
    campo.oncancel = () => resolve(null)
    campo.onchange = () => {
      const archivo = campo.files?.[0]
      if (!archivo) return resolve(null)
      const url = URL.createObjectURL(archivo)
      const img = new Image()
      img.onerror = () => {
        URL.revokeObjectURL(url)
        reject(new Error('No pudimos abrir esa imagen'))
      }
      img.onload = () => {
        URL.revokeObjectURL(url)
        const { ancho, alto } = reducir(img.naturalWidth, img.naturalHeight)
        const lienzo = document.createElement('canvas')
        lienzo.width = ancho
        lienzo.height = alto
        lienzo.getContext('2d')?.drawImage(img, 0, 0, ancho, alto)
        let calidad = 0.85
        let datos = lienzo.toDataURL('image/jpeg', calidad).split(',')[1] ?? ''
        while (datos.length * 0.75 > TOPE_BYTES && calidad > 0.4) {
          calidad -= 0.15
          datos = lienzo.toDataURL('image/jpeg', calidad).split(',')[1] ?? ''
        }
        resolve(datos || null)
      }
      img.src = url
    }
    campo.click()
  })
