import React, { useEffect, useState } from 'react'

import { View } from 'react-native'

import { useT } from '@contextos/Idioma'
import { RADIO, useColores } from '@tema'

import { Aparecer } from './Aparecer'
import { Mascota } from './Mascota'

/* Una respuesta rápida no alcanza a mostrar nada: parpadear molesta más que esperar. */
const TRAS_MS = 250

/** Mientras llega lo primero: Chadacami corriendo y la forma de lo que viene. Nunca una pantalla en blanco. */
export const Cargando: React.FC<{ filas?: number }> = ({ filas = 2 }) => {
  const c = useColores()
  const t = useT()
  const [ver, setVer] = useState(false)
  useEffect(() => {
    const r = setTimeout(() => setVer(true), TRAS_MS)
    return () => clearTimeout(r)
  }, [])
  if (!ver) return null
  return (
    <Aparecer>
      <View
        accessible
        accessibilityLabel={t('comun.cargando', 'Cargando')}
        accessibilityLiveRegion="polite"
        style={{ alignItems: 'center', gap: 14, paddingVertical: 12 }}
      >
        <Mascota pose="corre" tam={84} />
        {Array.from({ length: filas }, (_, n) => (
          <View
            key={n}
            style={{ width: n % 2 ? '70%' : '100%', height: 18, borderRadius: RADIO.mini, backgroundColor: c.hundido }}
          />
        ))}
      </View>
    </Aparecer>
  )
}
