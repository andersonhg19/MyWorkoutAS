import React, { useEffect, useRef, useState } from 'react'

import { Linking } from 'react-native'

import { Boton } from '@componentes/Boton'
import { Aviso, Pagina, Panel } from '@componentes/Panel'
import { Texto } from '@componentes/Texto'
import { useCuenta } from '@contextos/Cuenta'
import { useT } from '@contextos/Idioma'
import { useDatos } from '@hooks/useDatos'
import { aDia, aHora } from '@logica/formato'
import type { Reloj as Estado } from '@servicios/casa'
import { useColores } from '@tema'
import { copiar } from '@utils/dispositivo'

import type { Volver } from './CintaYPulso'

const CADA_MS = 3000
const INTENTOS = 20

type Prueba = 'no' | 'esperando' | 'bien' | 'solo_aviso' | 'sin_aviso'

/** Manda un aviso de prueba y espera a que el Atajo conteste: así se sabe que quedó bien, sin revisar ajustes a ojo. */
const useComprobar = (alCambiar: () => Promise<void>) => {
  const { api } = useCuenta()
  const [prueba, setPrueba] = useState<Prueba>('no')
  const vivo = useRef(true)
  useEffect(() => {
    vivo.current = true
    return () => void (vivo.current = false)
  }, [])
  const comprobar = async () => {
    if (!api) return
    setPrueba('esperando')
    try {
      const antes = (await api.reloj()).ultimoArranque
      if (!(await api.empezarReloj('prueba'))) return setPrueba('sin_aviso')
      for (let n = 0; n < INTENTOS && vivo.current; n += 1) {
        await new Promise((r) => setTimeout(r, CADA_MS))
        if ((await api.reloj()).ultimoArranque !== antes) {
          setPrueba('bien')
          return await alCambiar()
        }
      }
      if (vivo.current) setPrueba('solo_aviso')
    } catch {
      setPrueba('sin_aviso')
    }
  }
  return { prueba, comprobar }
}

const Copiable: React.FC<{ rotulo: string; valor: string }> = ({ rotulo, valor }) => {
  const c = useColores()
  const t = useT()
  const [copiado, setCopiado] = useState(false)
  return (
    <>
      <Texto tam={15} color={c.tinta2} selectable>
        {valor}
      </Texto>
      <Boton
        texto={copiado ? t('comun.copiado', 'Copiado') : rotulo}
        alTocar={() => void copiar(valor).then(setCopiado)}
      />
    </>
  )
}

export const Reloj: React.FC<Volver> = ({ volver }) => {
  const { api } = useCuenta()
  const t = useT()
  const { dato, poner, recargar, error } = useDatos('reloj', (a) => a.reloj())
  /* El enlace solo sale al vincular: el servidor guarda su huella, no el enlace. */
  const [nuevo, setNuevo] = useState<Estado | null>(null)
  const [falla, setFalla] = useState<string | null>(null)
  const { prueba, comprobar } = useComprobar(recargar)
  const vincular = () => {
    setFalla(null)
    api?.vincularReloj().then(
      (x) => {
        setNuevo(x)
        poner({ ...x, enlace: null })
      },
      (e: unknown) => setFalla(e instanceof Error ? e.message : 'Algo falló'),
    )
  }
  const textoPrueba = {
    no: null,
    esperando: t('reloj.esperando', 'Aviso enviado. Esperando a tu reloj…'),
    bien: t('reloj.bien', 'Listo: tu reloj contestó. Desde ahora empieza solo.'),
    solo_aviso: t('reloj.solo_aviso', 'El aviso salió, pero el reloj no contestó. Revisa el paso 2.'),
    sin_aviso: t('reloj.sin_aviso', 'El aviso no salió. Revisa la conexión y prueba otra vez.'),
  }[prueba]
  const enlace = nuevo?.enlace
  return (
    <Pagina titulo={t('perfil.reloj', 'Mi reloj y mis avisos')} alVolver={volver}>
      <Aviso texto={falla ?? error} />
      {!dato?.vinculado ? (
        <Panel>
          <Texto>
            {t(
              'reloj.que',
              'Cuando la banda arranque, tu teléfono recibirá un aviso privado y tu Apple Watch empezará a grabar. Se prepara una sola vez.',
            )}
          </Texto>
          <Boton
            texto={t('reloj.vincular', 'Vincular mi reloj')}
            clase="principal"
            alto={60}
            inactivo={!dato}
            alTocar={vincular}
          />
        </Panel>
      ) : (
        <>
          <Panel titulo={t('reloj.paso1', '1. Recibir avisos')}>
            <Texto>
              {t(
                'reloj.paso1_texto',
                'En tu teléfono instala la app gratuita ntfy y suscríbete a tu canal. Es como una clave: no lo compartas.',
              )}
            </Texto>
            {dato.tema && <Copiable rotulo={t('reloj.copiar_canal', 'Copiar mi canal')} valor={dato.tema} />}
          </Panel>
          <Panel titulo={t('reloj.paso2', '2. Apple Watch')}>
            {dato.atajoUrl ? (
              <>
                <Texto>
                  {t(
                    'reloj.paso2_texto',
                    'Copia tu enlace, añade el Atajo y pégalo cuando lo pida. Si iOS pregunta, permite que se ejecute sin confirmar.',
                  )}
                </Texto>
                {enlace && <Copiable rotulo={t('reloj.copiar_enlace', 'Copiar mi enlace')} valor={enlace} />}
                <Boton
                  texto={t('reloj.atajo', 'Añadir el Atajo')}
                  clase="principal"
                  alTocar={() => void Linking.openURL(dato.atajoUrl ?? '')}
                />
              </>
            ) : (
              <Texto>
                {t(
                  'reloj.sin_atajo',
                  'El Atajo para iPhone todavía no está publicado. Mientras tanto, recibirás el aviso y podrás empezar el reloj con un toque.',
                )}
              </Texto>
            )}
            {!enlace && dato.atajoUrl && (
              <Boton texto={t('reloj.renovar', 'Crear un enlace nuevo')} clase="plano" alTocar={vincular} />
            )}
          </Panel>
          <Panel titulo={t('reloj.paso3', '3. Comprobar')}>
            {dato.ultimoArranque && (
              <Texto>
                {t('reloj.ultimo', 'Última respuesta del reloj: {d}, {h}', {
                  d: aDia(dato.ultimoArranque),
                  h: aHora(dato.ultimoArranque),
                })}
              </Texto>
            )}
            <Boton
              texto={t('reloj.probar', 'Probar ahora')}
              inactivo={prueba === 'esperando'}
              alTocar={() => void comprobar()}
            />
            {textoPrueba && <Texto role="status">{textoPrueba}</Texto>}
          </Panel>
          <Boton
            texto={t('reloj.desvincular', 'Desvincular')}
            clase="plano"
            alTocar={() => {
              setNuevo(null)
              void api?.desvincularReloj().then(recargar, (e: unknown) => setFalla(String(e)))
            }}
          />
        </>
      )}
    </Pagina>
  )
}
