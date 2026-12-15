import React from 'react'

import { View } from 'react-native'

import { useColores } from '@tema'

import { Boton } from './Boton'
import { Texto } from './Texto'

interface Props {
  titulo: string
  unidad: string
  valor: number
  /** Pedido a la cinta y todavía sin confirmar. */
  pedido: number | null
  decimales: number
  alBajar: () => void
  alSubir: () => void
  inactivo: boolean
  ancho: boolean
}

export const Control: React.FC<Props> = (p) => {
  const c = useColores()
  const lado = p.ancho ? 80 : 64
  const nombre = p.titulo.toLowerCase()
  const boton = (texto: string, etiqueta: string, alTocar: () => void) => (
    <Boton
      texto={texto}
      etiqueta={etiqueta}
      alTocar={alTocar}
      inactivo={p.inactivo}
      alto={lado}
      tam={36}
      style={{ width: p.ancho ? lado : undefined, flexGrow: p.ancho ? 0 : 1, paddingHorizontal: 0 }}
    />
  )
  const cifra = (
    <View style={{ alignItems: 'center' }}>
      <Texto tam={p.ancho ? 72 : 40} peso="cifra">
        {p.valor.toFixed(p.decimales)}
      </Texto>
      <Texto tam={16} color={c.tinta2}>
        {p.unidad}
      </Texto>
    </View>
  )
  const espera = p.pedido !== null && p.pedido !== p.valor
  return (
    <View style={{ flex: 1, gap: 6, justifyContent: 'center' }}>
      <Texto tam={p.ancho ? 22 : 16} color={espera ? c.tinta : c.tinta2} style={{ textAlign: 'center' }}>
        {espera ? `${p.titulo} → ${p.pedido?.toFixed(p.decimales)}` : p.titulo}
      </Texto>
      {!p.ancho && cifra}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        {boton('−', `Bajar ${nombre}`, p.alBajar)}
        {p.ancho && cifra}
        {boton('+', `Subir ${nombre}`, p.alSubir)}
      </View>
    </View>
  )
}
