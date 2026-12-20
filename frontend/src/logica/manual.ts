import { guardarSesion } from './almacen'

interface Manual {
  id: string
  inicio: Date
  fin: Date
  nombre: string
  segundos: number
  distanciaM?: number
  kcal?: number
  planRef?: string
  usuario?: number
}

/** Un entreno sin cinta (rutina, fuerza o apuntado a mano): queda aquí y sube después. Solo lo que dijo la persona. */
export const guardarManual = (m: Manual) =>
  guardarSesion({
    id: m.id,
    inicio: m.inicio.toISOString(),
    fin: m.fin.toISOString(),
    nombre: m.nombre,
    segundos: m.segundos,
    distanciaM: m.distanciaM ?? 0,
    desnivelM: 0,
    kcal: m.kcal ?? 0,
    muestras: [],
    manual: true,
    planRef: m.planRef,
    usuario: m.usuario,
    estado: m.usuario === undefined ? undefined : 'pendiente',
  })
