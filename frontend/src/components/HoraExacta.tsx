import React from 'react'

import { View } from 'react-native'

import { useT } from '@contextos/Idioma'
import { aDiaCorto, aFecha, aHora } from '@logica/formato'
import { FUENTE, RADIO, useColores } from '@tema'

import { Boton } from './Boton'
import { Chips } from './Chips'
import { Texto } from './Texto'

const MIN = 60_000

/** El reloj del teléfono: se toca y se elige la hora exacta. Los botones afinan de a 5 minutos. */
export const CampoHora: React.FC<{ rotulo: string; hhmm: string; alCambiar: (hhmm: string) => void }> = ({
  rotulo,
  hhmm,
  alCambiar,
}) => {
  const c = useColores()
  const t = useT()
  const mover = (min: number) => {
    const [h, m] = hhmm.split(':').map(Number)
    const total = (h * 60 + m + min + 1440) % 1440
    alCambiar(`${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`)
  }
  const boton = (signo: -1 | 1) => (
    <Boton
      texto={signo < 0 ? '−' : '+'}
      etiqueta={
        signo < 0
          ? t('hora.antes', '{r}: 5 min antes', { r: rotulo })
          : t('hora.despues', '{r}: 5 min después', { r: rotulo })
      }
      tam={24}
      alto={56}
      style={{ width: 52, paddingHorizontal: 0 }}
      alTocar={() => mover(signo * 5)}
    />
  )
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      {boton(-1)}
      {React.createElement('input', {
        type: 'time',
        value: hhmm,
        'aria-label': rotulo,
        onChange: (e: { target: { value: string } }) => {
          if (/^\d\d:\d\d/.test(e.target.value)) alCambiar(e.target.value.slice(0, 5))
        },
        style: {
          flex: 1,
          minWidth: 0,
          height: 56,
          boxSizing: 'border-box',
          textAlign: 'center',
          fontFamily: FUENTE.cifra,
          fontSize: 28,
          color: c.tinta,
          backgroundColor: c.hundido,
          border: `2px solid ${c.bordeCampo}`,
          borderRadius: RADIO.control,
          colorScheme: 'dark',
        },
      })}
      {boton(1)}
    </View>
  )
}

interface Props {
  rotulo: string
  ms: number
  alCambiar: (ms: number) => void
}

/** Día y hora exacta. Los días son el de antes, el propio y el de después, sin pasar de hoy. */
export const HoraExacta: React.FC<Props> = ({ rotulo, ms, alCambiar }) => {
  const t = useT()
  const [base] = React.useState(ms)
  const mover = (n: number, desde = base) => {
    const d = new Date(desde)
    d.setDate(d.getDate() + n)
    return d
  }
  const hoy = aFecha()
  const dias = [-1, 0, 1].map((n) => aFecha(mover(n))).filter((f) => f <= hoy)
  const nombre = (f: string) =>
    f === hoy
      ? t('fecha.hoy', 'Hoy')
      : f === aFecha(mover(-1, Date.now()))
        ? t('fecha.ayer', 'Ayer')
        : aDiaCorto(`${f}T12:00:00`)
  const poner = (fecha: string, hhmm: string) => alCambiar(new Date(`${fecha}T${hhmm}:00`).getTime())
  const fecha = aFecha(new Date(ms))
  const hhmm = aHora(new Date(ms).toISOString())
  return (
    <View style={{ gap: 8 }}>
      <Texto peso="fuerte">{rotulo}</Texto>
      <Chips
        valor={fecha}
        opciones={dias.map((f) => [f, nombre(f)] as const)}
        etiqueta={rotulo}
        alElegir={(f) => poner(f, hhmm)}
      />
      <CampoHora rotulo={rotulo} hhmm={hhmm} alCambiar={(h) => poner(fecha, h)} />
    </View>
  )
}

/** Redondeado al minuto, que es lo que muestra el campo. */
export const alMinuto = (ms: number) => Math.floor(ms / MIN) * MIN
