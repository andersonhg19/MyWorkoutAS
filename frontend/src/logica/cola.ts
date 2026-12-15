/* Los entrenos se guardan primero aquí y después suben. El id lo pone el dispositivo: repetir una subida no duplica. */
import { ErrorApi, SESION_VENCIDA, SIN_RED } from '@servicios/api'
import type { ApiCasa } from '@servicios/casa'

import { cambiarSesion, leerSesiones } from './almacen'

const FRENO = 429
/** Duplicado en vuelo, perfil sin llenar, fallo inesperado y reloj adelantado: más tarde puede entrar. */
const MAS_TARDE = [101, 102, 103, 121]

let fila: Promise<unknown> = Promise.resolve()

/** Devuelve cuántas quedan sin subir. */
export const subirPendientes = (usuario: number, api: ApiCasa): Promise<number> => {
  /* De a una pasada: dos a la vez mandarían el mismo entreno dos veces. */
  const r = fila.then(() => pasada(usuario, api))
  fila = r.catch(() => undefined)
  return r
}

const pasada = async (usuario: number, api: ApiCasa): Promise<number> => {
  const pendientes = (await leerSesiones()).filter((s) => s.usuario === usuario && s.estado === 'pendiente')
  let quedan = pendientes.length
  for (const s of pendientes.reverse()) {
    try {
      await api.guardarSesion(s)
      await cambiarSesion(s.id, { estado: 'subida' })
      quedan -= 1
    } catch (e) {
      const codigo = e instanceof ErrorApi ? e.codigo : SIN_RED
      /* Sin red, sin sesión o con el servidor fallando se reintenta; un "no" del servidor es definitivo. */
      if ([SIN_RED, SESION_VENCIDA, FRENO].includes(codigo) || codigo >= 500) return quedan
      if (MAS_TARDE.includes(codigo)) continue
      await cambiarSesion(s.id, { estado: 'rechazada' })
      quedan -= 1
    }
  }
  return quedan
}
