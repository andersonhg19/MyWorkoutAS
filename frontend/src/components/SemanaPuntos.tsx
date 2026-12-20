import React from 'react'

import { View } from 'react-native'

import { useT } from '@contextos/Idioma'
import { PALETAS, useColores } from '@tema'

import { Aparecer } from './Aparecer'
import { Degradado } from './Degradado'
import { Icono } from './Icono'
import { Texto } from './Texto'

interface Props {
  minutos: number[]
  hoy: number
  /** Posiciones (0 = lunes) cubiertas con un protector. */
  protegidos?: number[]
  /** De lunes a domingo: cerró sus anillos. */
  cumplidos?: boolean[]
}

/** Los 7 días: lleno si cerró sus anillos, con escudo si lo protegió, con borde el de hoy, apagado lo que falta. */
export const SemanaPuntos: React.FC<Props> = ({ minutos, hoy, protegidos = [], cumplidos = [] }) => {
  const c = useColores()
  const t = useT()
  const dias = t('semana.letras', 'L M X J V S D').split(' ')
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      {dias.map((d, n) => {
        const min = minutos[n] ?? 0
        const hecho = cumplidos[n] ?? false
        const protegido = !hecho && protegidos.includes(n)
        return (
          <View
            key={n}
            style={{ alignItems: 'center', gap: 4 }}
            accessibilityLabel={`${d}: ${
              min > 0
                ? `${min} min`
                : protegido
                  ? t('racha.protegido', 'protegido')
                  : t('racha.sin_entreno', 'sin entreno')
            }`}
          >
            <Aparecer
              tras={n * 60}
              desde={hecho ? 10 : 0}
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                backgroundColor: hecho || protegido ? 'transparent' : c.hundido,
                borderWidth: n === hoy && !hecho ? 2 : 0,
                borderColor: c.accion,
              }}
            >
              {(hecho || protegido) && <Degradado colores={hecho ? c.degradado : PALETAS.ayuno} radio={18} />}
              {hecho || protegido ? (
                <Icono
                  nombre={hecho ? 'check' : 'escudo'}
                  color={hecho ? c.sobreAccion : c.sobreFoto}
                  tam={hecho ? 20 : 18}
                />
              ) : (
                <Texto tam="nota" peso="fuerte" color={c.tinta2}>
                  {d}
                </Texto>
              )}
            </Aparecer>
            {min > 0 && (
              <Texto tam="mini" color={c.tinta2}>
                {`${min}′`}
              </Texto>
            )}
          </View>
        )
      })}
    </View>
  )
}
