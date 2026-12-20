import { hayBluetooth } from '@cinta'

import type { Entrenando } from './useEntreno'

/** Se puede arrancar un entreno: hay cinta, o el navegador puede buscarla. */
export const puedeEmpezar = (e: Pick<Entrenando, 'conectando' | 'cinta'>) =>
  !e.conectando && (!!e.cinta || hayBluetooth())
