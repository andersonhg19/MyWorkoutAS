import type { Entrenando } from '@hooks/useEntreno'
import type { Ajustes } from '@logica/almacen'

/** Lo que la raíz reparte a todas las pantallas. */
export interface Comun {
  entrenando: Entrenando
  ajustes: Ajustes
  alAjustar: (a: Partial<Ajustes>) => void
  ir: (ruta: string) => void
}
