/* Lo que vive en este dispositivo: ajustes, cuentas que entraron, copia de lo último visto y entrenos por subir. */
import AsyncStorage from '@react-native-async-storage/async-storage'

import type { Preferencia } from '@cinta'
import type { Entreno, Muestra } from '@sesion'
import type { Visto } from '@sesion/contadores'

export interface Ajustes {
  pesoKg: number
  /** Del perfil: para estimar pasos. */
  alturaCm?: number
  velMax: number
  inclMax: number
  /** Pitidos y voz. Sin encenderlo la app solo vibra y no toca la música de otras apps. */
  sonido?: boolean
  /** false = la mascota calla: sin figura, solo sus mensajes cuando hacen falta. */
  mascota?: boolean
  /** El último color elegido en este equipo: para cuando nadie ha entrado. */
  tema?: string
  protocolo: Preferencia
  idioma: string
  /** Cómo ve la persona peso y medidas; siempre se guarda en kg y cm. */
  unidades: 'metrico' | 'imperial'
}
export const AJUSTES_INICIALES: Ajustes = {
  pesoKg: 75,
  velMax: 8,
  inclMax: 8,
  protocolo: 'auto',
  idioma: 'es',
  unidades: 'metrico',
}

export interface SesionGuardada {
  id: string
  inicio: string
  fin: string
  nombre: string
  segundos: number
  distanciaM: number
  desnivelM: number
  kcal: number
  /** Estimados por cadencia (≈). */
  pasos?: number
  /** Segundos a 3 MET o más. Sin dato cuentan todos. */
  segundosActivos?: number
  muestras: Muestra[]
  /** De quién es. Sin dueño = se entrenó sin cuenta y se queda aquí. */
  usuario?: number
  planRef?: string
  manual?: boolean
  sensacion?: 'facil' | 'bien' | 'cansancio' | 'dolor'
  /** Con la cinta de prueba: nunca sube ni cuenta. */
  prueba?: boolean
  estado?: 'pendiente' | 'subida' | 'rechazada'
}

export interface CuentaGuardada {
  userId: number
  nombre: string
  alias: string
  roles: string[]
  token: string
}

const CLAVE_AJUSTES = 'mwas.ajustes'
const CLAVE_SESIONES = 'mwas.sesiones'
const CLAVE_CUENTAS = 'mwas.cuentas'
const CLAVE_IMPORTADOS = 'mwas.importados'
const CLAVE_BORRADORES = 'mwas.borradores'
const CLAVE_VISTO = 'mwas.contador'
/** Un borrador sin tocar este rato ya no es de un entreno abierto en otra pestaña. */
const BORRADOR_QUIETO_MS = 60000
const MAX_SESIONES = 100
const MAX_IMPORTADOS = 40

export const leer = async <T>(clave: string): Promise<T | null> => {
  try {
    return JSON.parse((await AsyncStorage.getItem(clave)) ?? 'null') as T | null
  } catch {
    return null
  }
}
export const escribir = (clave: string, valor: unknown) => AsyncStorage.setItem(clave, JSON.stringify(valor))

/** Al salir de una cuenta en un equipo compartido: se borran las copias de sus datos (perfil, ciclo, medidas,
 * ayunos, historial). Lo que falta por subir (entrenos y avance del plan) se queda para no perderlo. */
export const olvidarCopias = async (userId: number) => {
  const claves = await AsyncStorage.getAllKeys()
  const suyas = claves.filter((k) => k.startsWith(`mwas.cache.${userId}.`) && !k.endsWith('.plan'))
  await Promise.all(suyas.map((k) => AsyncStorage.removeItem(k)))
}
/** Cuenta borrada: aquí tampoco queda nada suyo, ni lo pendiente ni los entrenos guardados. */
export const olvidarTodoDe = async (userId: number) => {
  const claves = await AsyncStorage.getAllKeys()
  await Promise.all(claves.filter((k) => k.startsWith(`mwas.cache.${userId}.`)).map((k) => AsyncStorage.removeItem(k)))
  await enFila(async () => {
    for (const clave of [CLAVE_SESIONES, CLAVE_BORRADORES])
      await escribir(
        clave,
        (await leerLista<SesionGuardada>(clave)).filter((x) => x.usuario !== userId),
      )
  })
}
const leerLista = async <T>(clave: string): Promise<T[]> => {
  const l = await leer<T[]>(clave)
  return Array.isArray(l) ? l : []
}

export const leerAjustes = async (): Promise<Ajustes> => ({
  ...AJUSTES_INICIALES,
  ...(await leer<Partial<Ajustes>>(CLAVE_AJUSTES)),
})
export const guardarAjustes = (a: Ajustes) => escribir(CLAVE_AJUSTES, a)

export const leerCuentas = () => leerLista<CuentaGuardada>(CLAVE_CUENTAS)
export const guardarCuentas = (c: CuentaGuardada[]) => escribir(CLAVE_CUENTAS, c)

export const leerImportados = () => leerLista<Entreno>(CLAVE_IMPORTADOS)
export const guardarImportado = async (e: Entreno): Promise<Entreno[]> => {
  const lista = [e, ...(await leerImportados()).filter((x) => x.id !== e.id)].slice(0, MAX_IMPORTADOS)
  await escribir(CLAVE_IMPORTADOS, lista)
  return lista
}
export const quitarImportado = async (id: string): Promise<Entreno[]> => {
  const lista = (await leerImportados()).filter((x) => x.id !== id)
  await escribir(CLAVE_IMPORTADOS, lista)
  return lista
}

/* Guardar, marcar y subir tocan la misma lista: van en fila para no pisarse. */
let fila: Promise<unknown> = Promise.resolve()
const enFila = <T>(f: () => Promise<T>): Promise<T> => {
  const r = fila.then(f)
  fila = r.catch(() => undefined)
  return r
}

/** Hasta dónde contó la caminadora en el último entreno guardado. */
export const leerVisto = () => leer<Visto>(CLAVE_VISTO)
export const guardarVisto = (v: Visto | null) => (v ? escribir(CLAVE_VISTO, v) : Promise.resolve())

export const leerSesiones = () => leerLista<SesionGuardada>(CLAVE_SESIONES)

/** Al llenarse se va lo más viejo que ya esté a salvo en el servidor; lo pendiente no se pierde nunca. */
const recortar = (s: SesionGuardada[]): SesionGuardada[] => {
  let sobran = s.length - MAX_SESIONES
  if (sobran <= 0) return s
  return s
    .reverse()
    .filter((x) => x.estado === 'pendiente' || sobran-- <= 0)
    .reverse()
}

const anotar = async (s: SesionGuardada) => {
  const otras = (await leerSesiones()).filter((x) => x.id !== s.id)
  await escribir(CLAVE_SESIONES, recortar([s, ...otras]))
}
const leerBorradores = () => leerLista<SesionGuardada>(CLAVE_BORRADORES)

/** Guarda el entreno terminado y suelta su borrador. */
export const guardarSesion = (s: SesionGuardada) =>
  enFila(async () => {
    await anotar(s)
    await escribir(
      CLAVE_BORRADORES,
      (await leerBorradores()).filter((x) => x.id !== s.id),
    )
  })

/** Lo que va del entreno en curso: si la página se cierra o se acaba la batería, no se pierde. */
export const guardarBorrador = (s: SesionGuardada) =>
  enFila(async () => escribir(CLAVE_BORRADORES, [s, ...(await leerBorradores()).filter((x) => x.id !== s.id)]))

/** Pasa al historial los entrenos que quedaron a medias. @return cuántos recuperó. */
export const recuperarBorradores = (enCurso?: string): Promise<number> =>
  enFila(async () => {
    const todos = await leerBorradores()
    const sueltos = todos.filter((b) => b.id !== enCurso && Date.now() - Date.parse(b.fin) > BORRADOR_QUIETO_MS)
    if (sueltos.length === 0) return 0
    for (const b of sueltos) await anotar(b)
    await escribir(
      CLAVE_BORRADORES,
      todos.filter((b) => !sueltos.includes(b)),
    )
    return sueltos.length
  })

export const cambiarSesion = (id: string, cambio: Partial<SesionGuardada>) =>
  enFila(async () => {
    const lista = await leerSesiones()
    await escribir(
      CLAVE_SESIONES,
      lista.map((s) => (s.id === id ? { ...s, ...cambio } : s)),
    )
  })
