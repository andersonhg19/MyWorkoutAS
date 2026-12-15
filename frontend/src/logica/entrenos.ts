import { LIMITES_PRUDENTES, Limites } from '@cinta'
import type { Perfil } from '@servicios/casa'
import type { Entreno, Topes } from '@sesion'

import { PerfilDeEntreno, TipoSuelta, evaluarCribado, sesionSuelta, sueltasPara } from '../planes'
import { perfilDeEntreno } from './miPlan'
import { limitesDeUso, topeDeSalud } from './propuesta'

/** Para dibujar un entreno antes de conectar la cinta. */
export const LIMITES_VISTA: Limites = { ...LIMITES_PRUDENTES, velMax: 25, inclMax: 15, admiteInclinacion: true }

/** Para mirar planes y sesiones sin haber llenado los datos. */
export const PERSONA_MEDIA: PerfilDeEntreno = {
  edad: 35,
  sexo: 'X',
  pesoKg: 70,
  alturaCm: 168,
  nivel: 'poco',
  objetivo: 'habito',
  diasPorSemana: 3,
  minutosPorSesion: 30,
  correPermitido: true,
  betabloqueante: false,
  embarazo: false,
}

export interface Suelta {
  tipo: TipoSuelta
  entreno: Entreno
}

/** Las sesiones sueltas al alcance de esta persona, a su ritmo. No se recortan a su tiempo: la duración se ve antes. */
export const sueltasDe = (perfil: Perfil | null | undefined, topes: Topes, cinta: Limites | undefined): Suelta[] => {
  const persona = perfil ? perfilDeEntreno(perfil) : PERSONA_MEDIA
  const limites = limitesDeUso(topes, cinta)
  const ajuste = { topeZona: perfil ? topeDeSalud(perfil) : undefined }
  return sueltasPara(persona, perfil ? evaluarCribado(perfil.entreno.cribado) : null).map((x) => ({
    tipo: x.tipo,
    entreno: sesionSuelta(x, persona, limites, ajuste),
  }))
}
