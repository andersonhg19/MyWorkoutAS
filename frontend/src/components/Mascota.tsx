/* Chadacami en pantalla: su figura animada y, si habla, el globo al lado. El dibujo vive en @logica/chadacami. */
import React, { useMemo } from 'react'

import { Image, View } from 'react-native'

import { useMascotaCallada } from '@contextos/Mascota'
import { useMenosMovimiento } from '@hooks/useMenosMovimiento'
import { ALTO, ANCHO, POSES, Pose, svgMascota } from '@logica/chadacami'
import { RADIO, useColores } from '@tema'

import { Texto } from './Texto'

export { POSES, svgMascota }
export type { Pose }
export const NOMBRE_MASCOTA = 'Chadacami'

const FRASE: Record<Pose, string> = {
  hola: `${NOMBRE_MASCOTA}, el perro deportista, saluda`,
  corre: `${NOMBRE_MASCOTA} corre`,
  celebra: `${NOMBRE_MASCOTA} celebra saltando`,
  pesa: `${NOMBRE_MASCOTA} levanta pesas`,
  descansa: `${NOMBRE_MASCOTA} descansa`,
  come: `${NOMBRE_MASCOTA} come una manzana`,
  piensa: `${NOMBRE_MASCOTA} piensa`,
  anima: `${NOMBRE_MASCOTA} te anima`,
  agua: `${NOMBRE_MASCOTA} toma agua`,
  triste: `${NOMBRE_MASCOTA} está triste`,
  sale: `${NOMBRE_MASCOTA} se va triste`,
}

interface Props {
  pose?: Pose
  tam?: number
  /** Lo que dice, en un globo al lado. */
  dice?: string
  /** Velocidad de la animación: 1 = normal. En la cinta sigue los km/h reales. */
  ritmo?: number
  /** Sin animación aunque el teléfono no pida menos movimiento. */
  quieto?: boolean
}

export const Mascota: React.FC<Props> = ({ pose = 'hola', tam = 120, dice, ritmo = 1, quieto }) => {
  const c = useColores()
  const callada = useMascotaCallada()
  const menos = useMenosMovimiento()
  const parado = !!quieto || menos
  /* Pasos de 0,25 para no rehacer el dibujo con cada décima de km/h. */
  const paso = Math.round(ritmo * 4) / 4
  const uri = useMemo(
    () => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMascota(pose, paso, parado, c.ropa))}`,
    [pose, paso, parado, c.ropa],
  )
  if (callada && !dice) return null
  const figura = callada ? null : (
    <Image
      source={{ uri }}
      accessibilityLabel={FRASE[pose] ?? NOMBRE_MASCOTA}
      style={{ width: tam, height: (tam * ALTO) / ANCHO }}
      resizeMode="contain"
    />
  )
  if (!dice) return figura
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      {figura}
      <View
        style={{
          flex: 1,
          backgroundColor: c.hundido,
          borderRadius: RADIO.panel,
          borderBottomLeftRadius: 6,
          padding: 14,
          borderWidth: 1,
          borderColor: c.linea,
        }}
      >
        <Texto tam={13} peso="fuerte" color={c.accion}>
          {NOMBRE_MASCOTA}
        </Texto>
        <Texto tam={16}>{dice}</Texto>
      </View>
    </View>
  )
}
