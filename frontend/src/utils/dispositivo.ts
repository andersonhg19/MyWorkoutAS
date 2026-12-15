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
