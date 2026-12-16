import { anotarCinta } from './bitacora'
import { CintaFitshow } from './fitshow'
import { CintaFtms } from './ftms'
import { Cinta, Enlace, Protocolo } from './tipos'

export type Preferencia = Protocolo | 'auto'

/** En automático va primero el estándar FTMS: la cinta de la casa lo anuncia. Si la cinta lo niega,
    se usa el protocolo FitShow sobre la misma conexión. La preferencia se puede fijar en Ajustes. */
export const conectarCinta = async (enlace: Enlace, preferencia: Preferencia = 'auto'): Promise<Cinta> => {
  const elegida = (c: Cinta) => {
    anotarCinta(`protocolo ${c.protocolo}, controlable: ${c.controlable}`)
    return c
  }
  try {
    if (preferencia !== 'ftms') {
      const ftms = preferencia === 'auto' ? await CintaFtms.conectar(enlace) : null
      if (ftms?.controlable) return elegida(ftms)
      const fitshow = await CintaFitshow.conectar(enlace)
      if (fitshow) return elegida(fitshow)
      if (ftms) return elegida(ftms)
    }
    const soloFtms = await CintaFtms.conectar(enlace)
    if (soloFtms) return elegida(soloFtms)
  } catch (e) {
    enlace.cerrar()
    throw e
  }
  enlace.cerrar()
  const vistos = enlace.vistos?.length ? enlace.vistos.join(', ') : 'ninguno'
  throw new Error(`Este equipo no habla un idioma de caminadora conocido (canales: ${vistos})`)
}
