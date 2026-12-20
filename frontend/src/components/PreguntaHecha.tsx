import React from 'react'

import { useT } from '@contextos/Idioma'

import { Boton } from './Boton'
import { Mascota } from './Mascota'
import { Pagina, Panel } from './Panel'

export type Hecha = 'si' | 'parte' | 'no'
type Volver = { texto: string; ir: () => void }

/** Sin cinta, la app no puede saber si se entrenó: se pregunta, y solo cuenta lo que la persona diga. */
export const PreguntaHecha: React.FC<{
  titulo: string
  volver: Volver
  dice: string
  inactivo?: boolean
  alResponder: (h: Hecha) => void
}> = ({ titulo, volver, dice, inactivo, alResponder }) => {
  const t = useT()
  return (
    <Pagina titulo={titulo} alVolver={volver}>
      <Panel destacado>
        <Mascota pose="hola" tam={120} dice={dice} />
      </Panel>
      <Boton
        texto={t('rutinas.si', 'Sí, completa')}
        clase="principal"
        alto={60}
        inactivo={inactivo}
        alTocar={() => alResponder('si')}
      />
      <Boton
        texto={t('rutinas.parte', 'Hice una parte')}
        alto={56}
        inactivo={inactivo}
        alTocar={() => alResponder('parte')}
      />
      <Boton
        texto={t('rutinas.no', 'No la hice')}
        clase="plano"
        inactivo={inactivo}
        alTocar={() => alResponder('no')}
      />
    </Pagina>
  )
}

/** El cierre de un entreno sin cinta: celebra si se guardó y, si no, lo dice sin regañar. */
export const FinDeEntreno: React.FC<{
  titulo: string
  volver: Volver
  guardada: boolean
  dice: string
  alSalir: () => void
}> = ({ titulo, volver, guardada, dice, alSalir }) => {
  const t = useT()
  return (
    <Pagina titulo={titulo} alVolver={volver}>
      <Panel destacado>
        <Mascota pose={guardada ? 'celebra' : 'hola'} tam={120} dice={dice} />
      </Panel>
      <Boton texto={t('comun.listo', 'Listo')} clase="principal" alto={60} alTocar={alSalir} />
    </Pagina>
  )
}
