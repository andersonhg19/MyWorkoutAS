import React, { useState } from 'react'

import { View } from 'react-native'

import { useT } from '@contextos/Idioma'
import { aFecha, aMes } from '@logica/formato'
import { RADIO, useColores } from '@tema'

import { Boton } from './Boton'
import { Degradado } from './Degradado'
import { Icono, NombreIcono } from './Icono'
import { Texto } from './Texto'

const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

export interface PintaDia {
  /** Relleno: se logró. */
  colores?: [string, string]
  /** Solo el borde: algo hubo, pero no alcanzó. */
  borde?: string
  icono?: NombreIcono
  tinta?: string
  etiqueta: string
}

interface Props {
  mesesAtras: number
  pintar: (fecha: string) => PintaDia
  alCambiar?: (mes: Date) => void
}

/** Un mes de un vistazo, de lunes a domingo; con las flechas se mira hacia atrás. */
export const Mes: React.FC<Props> = ({ mesesAtras, pintar, alCambiar }) => {
  const c = useColores()
  const t = useT()
  const [atras, setAtras] = useState(0)
  const hoy = new Date()
  const mesDe = (n: number) => new Date(hoy.getFullYear(), hoy.getMonth() - n, 1)
  const mes = mesDe(atras)
  const mover = (n: number) => {
    setAtras(n)
    alCambiar?.(mesDe(n))
  }
  const cuantos = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate()
  const celdas: (string | null)[] = [
    ...Array.from({ length: (mes.getDay() + 6) % 7 }, () => null),
    ...Array.from({ length: cuantos }, (_, n) => aFecha(new Date(mes.getFullYear(), mes.getMonth(), n + 1))),
  ]
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Boton
          texto=""
          icono="atras"
          etiqueta={t('ayuno.mes_antes', 'Mes anterior')}
          clase="plano"
          alto={44}
          inactivo={atras >= mesesAtras}
          alTocar={() => mover(atras + 1)}
        />
        <Texto peso="fuerte" style={{ flex: 1, textAlign: 'center' }}>
          {aMes(mes)}
        </Texto>
        <Boton
          texto=""
          icono="chevron"
          etiqueta={t('ayuno.mes_despues', 'Mes siguiente')}
          clase="plano"
          alto={44}
          inactivo={atras === 0}
          alTocar={() => mover(atras - 1)}
        />
      </View>
      <View style={{ flexDirection: 'row' }}>
        {DIAS.map((d) => (
          <Texto key={d} tam="mini" color={c.tinta2} style={{ width: `${100 / 7}%`, textAlign: 'center' }}>
            {d}
          </Texto>
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {celdas.map((f, n) => {
          const x = f ? pintar(f) : null
          return (
            <View
              key={f ?? `h${n}`}
              style={{ width: `${100 / 7}%`, height: 44, alignItems: 'center', justifyContent: 'center' }}
            >
              {f && x && (
                <View
                  accessible
                  accessibilityLabel={x.etiqueta}
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: RADIO.pastilla,
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                    borderWidth: !x.colores && (x.borde || f === aFecha(hoy)) ? 2 : 0,
                    borderColor: x.borde ?? c.linea,
                  }}
                >
                  {x.colores && <Degradado colores={x.colores} radio={18} />}
                  {x.icono ? (
                    <Icono nombre={x.icono} color={x.tinta ?? c.tinta} tam={18} />
                  ) : (
                    <Texto
                      tam="nota"
                      peso={x.colores ? 'fuerte' : undefined}
                      color={x.colores ? (x.tinta ?? c.sobreAccion) : c.tinta2}
                    >
                      {String(Number(f.slice(8)))}
                    </Texto>
                  )}
                </View>
              )}
            </View>
          )
        })}
      </View>
    </View>
  )
}
