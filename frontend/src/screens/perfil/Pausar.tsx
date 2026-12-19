import React, { useState } from 'react'

import { Boton } from '@componentes/Boton'
import { Aviso, Opciones, Pagina, Panel } from '@componentes/Panel'
import { Texto } from '@componentes/Texto'
import { useCuenta } from '@contextos/Cuenta'
import { useT } from '@contextos/Idioma'
import { useDatos } from '@hooks/useDatos'
import { aDia, aFecha } from '@logica/formato'
import { mensajeDe } from '@utils/errores'

import type { Volver } from './CintaYPulso'

const masDias = (n: number) => aFecha(new Date(Date.now() + n * 86400000))

export const Pausar: React.FC<Volver> = ({ volver }) => {
  const { api } = useCuenta()
  const t = useT()
  const { dato, recargar, error } = useDatos('semana', (a) => a.miSemana())
  const [hace, setHace] = useState(0)
  const [dias, setDias] = useState(7)
  const [motivo, setMotivo] = useState<string>('descanso')
  const [falla, setFalla] = useState<string | null>(null)
  const hacer = (f: Promise<unknown> | undefined) => {
    setFalla(null)
    f?.then(recargar).catch((e: unknown) => setFalla(mensajeDe(e)))
  }
  return (
    <Pagina titulo={t('perfil.pausa', 'Pausar mi racha')} alVolver={volver}>
      <Aviso texto={falla ?? error} />
      {dato?.pausa ? (
        <Panel>
          <Texto>
            {t('pausa.activa', 'En pausa del {a} al {b}. Tu racha está a salvo y no gasta comodines.', {
              a: aDia(dato.pausa.desde),
              b: aDia(dato.pausa.hasta),
            })}
          </Texto>
          <Boton
            texto={t('pausa.terminar', 'Terminar la pausa')}
            clase="principal"
            alTocar={() => hacer(api?.terminarPausa())}
          />
        </Panel>
      ) : (
        <Panel>
          <Texto>
            {t(
              'pausa.texto',
              'Enfermedad, viaje o descanso: la racha se congela. Si entrenas durante la pausa, también suma.',
            )}
          </Texto>
          <Opciones
            rotulo={t('pausa.desde', 'Desde')}
            valor={hace}
            opciones={[
              [0, t('historial.hoy', 'Hoy')],
              [3, t('pausa.hace3', 'Hace 3 días')],
              [7, t('pausa.hace7', 'Hace una semana')],
            ]}
            alElegir={setHace}
          />
          <Opciones
            rotulo={t('pausa.dura', 'Hasta')}
            valor={dias}
            opciones={[
              [3, t('pausa.en3', 'En 3 días')],
              [7, t('pausa.en7', 'En una semana')],
              [14, t('pausa.en14', 'En 2 semanas')],
              [30, t('pausa.en30', 'En un mes')],
            ]}
            alElegir={setDias}
          />
          <Opciones
            rotulo={t('pausa.motivo', 'Motivo (solo lo ves tú)')}
            valor={motivo}
            opciones={[
              ['descanso', t('pausa.descanso', 'Descanso')],
              ['viaje', t('pausa.viaje', 'Viaje')],
              ['lesion', t('pausa.lesion', 'Lesión o enfermedad')],
            ]}
            alElegir={setMotivo}
          />
          <Boton
            texto={t('pausa.pausar', 'Pausar')}
            clase="principal"
            alTocar={() => hacer(api?.pausar({ desde: masDias(-hace), hasta: masDias(dias), motivo }))}
          />
        </Panel>
      )}
    </Pagina>
  )
}
