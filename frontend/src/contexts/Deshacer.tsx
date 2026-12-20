import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

import { View } from 'react-native'

import { Aparecer } from '@componentes/Aparecer'
import { Boton } from '@componentes/Boton'
import { Texto } from '@componentes/Texto'
import { RADIO, useColores } from '@tema'
import { mensajeDe } from '@utils/errores'

import { useT } from './Idioma'

interface Pendiente {
  /** «Comida borrada». */
  texto: string
  /** Lo que de verdad borra: se llama si nadie lo deshace. */
  hacer: () => Promise<unknown> | undefined
  /** Vuelve a poner en pantalla lo que se quitó; también si el borrado falla. */
  volver: () => void
}

/** Lo que tarda en borrarse de verdad. */
export const DESHACER_MS = 5000

const Contexto = createContext<(p: Pendiente) => void>(() => undefined)

/**
 * Los borrados baratos no preguntan: se quitan al instante y durante 5 s se pueden deshacer. Vive en la raíz para que
 * cambiar de pantalla no lo cancele. Lo caro (fotos, entrenos, planes) sigue con `Confirmar`.
 */
export const ProveedorDeshacer: React.FC<React.PropsWithChildren> = ({ children }) => {
  const c = useColores()
  const t = useT()
  const [ver, setVer] = useState<{ texto: string; falla?: boolean } | null>(null)
  const actual = useRef<{ p: Pendiente; reloj: ReturnType<typeof setTimeout> } | null>(null)

  const cumplir = useCallback(() => {
    const x = actual.current
    if (!x) return
    clearTimeout(x.reloj)
    actual.current = null
    setVer(null)
    void Promise.resolve(x.p.hacer()).catch((e: unknown) => {
      x.p.volver()
      setVer({ texto: mensajeDe(e), falla: true })
    })
  }, [])

  const pedir = useCallback(
    (p: Pendiente) => {
      /* Uno nuevo: el anterior ya no se puede deshacer. */
      cumplir()
      actual.current = { p, reloj: setTimeout(cumplir, DESHACER_MS) }
      setVer({ texto: p.texto })
    },
    [cumplir],
  )

  useEffect(() => cumplir, [cumplir])

  const deshacer = () => {
    const x = actual.current
    if (x) {
      clearTimeout(x.reloj)
      actual.current = null
      x.p.volver()
    }
    setVer(null)
  }

  return (
    <Contexto.Provider value={useMemo(() => pedir, [pedir])}>
      {children}
      {ver && (
        <View style={{ position: 'absolute', left: 16, right: 16, bottom: 76, alignItems: 'center' }}>
          <Aparecer dura={180}>
            <View
              role="status"
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                paddingLeft: 18,
                paddingRight: 6,
                borderRadius: RADIO.control,
                backgroundColor: c.hundido,
                borderWidth: 1,
                borderColor: ver.falla ? c.error : c.bordeCampo,
                boxShadow: '0 8px 24px rgba(0, 0, 0, 0.5)',
              }}
            >
              <Texto style={{ flexShrink: 1 }}>{ver.texto}</Texto>
              <Boton
                texto={ver.falla ? t('comun.cerrar', 'Cerrar') : t('comun.deshacer', 'Deshacer')}
                clase="plano"
                alTocar={deshacer}
              />
            </View>
          </Aparecer>
        </View>
      )}
    </Contexto.Provider>
  )
}

export const useDeshacer = () => useContext(Contexto)
