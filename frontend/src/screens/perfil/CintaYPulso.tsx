import React, { useState } from 'react'

import { Boton } from '@componentes/Boton'
import { Aviso, Contador, Opciones, Pagina, Panel } from '@componentes/Panel'
import { Texto } from '@componentes/Texto'
import { useCuenta } from '@contextos/Cuenta'
import { useT } from '@contextos/Idioma'
import { useColores } from '@tema'

import type { Comun } from '../comun'

const PROTOCOLOS = { auto: 'Automático', ftms: 'FTMS', fitshow: 'FitShow' } as const
export interface Volver {
  volver: { texto: string; ir: () => void }
}

export const CintaYPulso: React.FC<Comun & Volver> = ({ ajustes, alAjustar, entrenando, volver }) => {
  const { perfil, api, ponerPerfil } = useCuenta()
  const c = useColores()
  const t = useT()
  const [error, setError] = useState<string | null>(null)
  const { cinta, diagnostico } = entrenando
  const lim = cinta?.limites

  /* Con cuenta, los límites son de la persona; sin cuenta, del dispositivo. */
  const cambiar = (x: { velMax?: number; inclMax?: number; pesoKg?: number }) => {
    if (!perfil || !api) return alAjustar(x)
    const { plan, casa, ...resto } = perfil
    const nuevo = { ...resto, ...x }
    setError(null)
    ponerPerfil({ ...nuevo, plan, casa })
    api.guardarPerfil(nuevo).catch((e: unknown) => {
      ponerPerfil(perfil)
      setError(e instanceof Error ? e.message : 'Algo falló')
    })
  }
  return (
    <Pagina titulo={t('perfil.cinta', 'Cinta y límites')} alVolver={volver}>
      <Aviso texto={error} />
      <Panel titulo={t('cinta.limites', 'Tus límites')}>
        <Contador
          rotulo={t('datos.velmax', 'Velocidad máxima')}
          valor={ajustes.velMax}
          unidad="km/h"
          min={2}
          max={18}
          alCambiar={(velMax) => cambiar({ velMax })}
        />
        <Contador
          rotulo={t('datos.inclmax', 'Inclinación máxima')}
          valor={ajustes.inclMax}
          unidad="%"
          min={0}
          max={15}
          alCambiar={(inclMax) => cambiar({ inclMax })}
        />
        {!perfil && (
          <Contador
            rotulo={t('cinta.peso', 'Peso')}
            valor={ajustes.pesoKg}
            unidad="kg"
            min={30}
            max={200}
            alCambiar={(pesoKg) => cambiar({ pesoKg })}
          />
        )}
        <Opciones
          rotulo={t('cinta.voz', 'Voz que avisa los cambios')}
          valor={ajustes.voz}
          opciones={[
            [true, t('comun.encendida', 'Encendida')],
            [false, t('comun.apagada', 'Apagada')],
          ]}
          alElegir={(voz) => alAjustar({ voz })}
        />
        <Opciones
          rotulo={t('cinta.mascota', 'Chadacami en pantalla')}
          valor={ajustes.mascota !== false}
          opciones={[
            [true, t('comun.visible', 'Visible')],
            [false, t('comun.callado', 'Callado')],
          ]}
          alElegir={(mascota) => alAjustar({ mascota })}
        />
      </Panel>
      <Panel titulo={t('cinta.idioma', 'Idioma de la cinta')}>
        <Texto>{t('cinta.idioma_nota', 'Cámbialo solo si no obedece, y vuelve a conectar después.')}</Texto>
        <Opciones
          valor={ajustes.protocolo}
          opciones={(['auto', 'ftms', 'fitshow'] as const).map((x) => [x, PROTOCOLOS[x]] as const)}
          alElegir={(protocolo) => alAjustar({ protocolo })}
        />
        {cinta && lim && (
          <Texto tam={15} color={c.tinta2} selectable>
            {`En uso: ${PROTOCOLOS[cinta.protocolo]}. Límites ${lim.confirmados ? 'informados por la cinta' : 'supuestos'}: ${lim.velMin} a ${lim.velMax} km/h, ${lim.inclMin} a ${lim.inclMax} %.`}
          </Texto>
        )}
        <Texto tam={14} color={c.tinta2} selectable>
          {diagnostico.length ? diagnostico.join('\n') : t('cinta.sin_avisos', 'Sin avisos')}
        </Texto>
        {cinta && (
          <Boton texto={t('cinta.desconectar', 'Desconectar')} clase="plano" alTocar={entrenando.desconectar} />
        )}
      </Panel>
    </Pagina>
  )
}
