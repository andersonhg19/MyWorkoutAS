import { urlApi } from '@config'

export type Servicio = 'AUTH-SERVICE' | 'LANGUAGE-SERVICE' | 'ADMINISTRATION-SERVICE' | 'ENTRENO-SERVICE'

/** Códigos propios; los demás son los `errorCode` del servidor. */
export const SIN_RED = 0
export const SESION_VENCIDA = 401

export class ErrorApi extends Error {
  constructor(
    mensaje: string,
    readonly codigo: number,
  ) {
    super(mensaje)
  }
}

interface ResultDTO {
  correct: boolean
  message: string
  errorCode: number
  object: unknown
}

const ESPERA_MS = 12000

export const pedir = async <T>(servicio: Servicio, ruta: string, cuerpo: unknown = {}, token?: string): Promise<T> => {
  const corte = new AbortController()
  const reloj = setTimeout(() => corte.abort(), ESPERA_MS)
  let estado = 0
  let r: ResultDTO | null = null
  try {
    const res = await fetch(`${urlApi(globalThis.location)}/${servicio}/myworkoutas/v1${ruta}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      body: JSON.stringify(cuerpo),
      signal: corte.signal,
    })
    estado = res.status
    r = (await res.json()) as ResultDTO
  } catch {
    /* Con respuesta pero sin JSON decide el estado HTTP, abajo. */
  } finally {
    clearTimeout(reloj)
  }
  if (estado === SESION_VENCIDA) throw new ErrorApi('Vuelve a entrar para guardar en tu cuenta.', SESION_VENCIDA)
  /* 502, 503 y 504 los pone el gateway mientras un servicio arranca: para la persona es "sin conexión". */
  if (estado === 0 || estado >= 502) throw new ErrorApi('Sin conexión con la casa.', SIN_RED)
  if (!r?.correct) throw new ErrorApi(r?.message ?? `Algo falló. Código: ${estado}`, r?.errorCode || estado)
  return r.object as T
}
