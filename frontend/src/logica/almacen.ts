/* Lo que se guarda en este dispositivo hasta que exista el servidor (Ola 4). */
import AsyncStorage from '@react-native-async-storage/async-storage'

import type { Preferencia } from '@cinta'
import type { Muestra } from '@sesion'

export interface Ajustes {
  pesoKg: number
  velMax: number
  inclMax: number
  voz: boolean
  protocolo: Preferencia
}
export const AJUSTES_INICIALES: Ajustes = { pesoKg: 75, velMax: 8, inclMax: 8, voz: true, protocolo: 'auto' }

export interface SesionGuardada {
  id: string
  inicio: string
  fin: string
  nombre: string
  segundos: number
  distanciaM: number
  desnivelM: number
  kcal: number
  muestras: Muestra[]
}

const CLAVE_AJUSTES = 'mwas.ajustes'
const CLAVE_SESIONES = 'mwas.sesiones'
const MAX_SESIONES = 100

const leer = async (clave: string): Promise<unknown> => {
  try {
    return JSON.parse((await AsyncStorage.getItem(clave)) ?? 'null')
  } catch {
    return null
  }
}

export const leerAjustes = async (): Promise<Ajustes> => ({
  ...AJUSTES_INICIALES,
  ...((await leer(CLAVE_AJUSTES)) as Partial<Ajustes> | null),
})
export const guardarAjustes = (a: Ajustes) => AsyncStorage.setItem(CLAVE_AJUSTES, JSON.stringify(a))

export const leerSesiones = async (): Promise<SesionGuardada[]> => {
  const s = await leer(CLAVE_SESIONES)
  return Array.isArray(s) ? (s as SesionGuardada[]) : []
}
export const guardarSesion = async (s: SesionGuardada) => {
  const otras = (await leerSesiones()).filter((x) => x.id !== s.id)
  await AsyncStorage.setItem(CLAVE_SESIONES, JSON.stringify([s, ...otras].slice(0, MAX_SESIONES)))
}
