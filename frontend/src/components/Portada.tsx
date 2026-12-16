import React from 'react'

import { Pressable, View } from 'react-native'

import { RADIO, useColores } from '@tema'

import { Arte, GrupoFoto } from './Arte'
import { Texto } from './Texto'

interface Props {
  grupo: GrupoFoto
  semilla?: string
  /** Arriba, pequeño: "TU PLAN · SEMANA 2 DE 8". */
  encima?: string
  /** El protagonista: "Sesión 3", "Día 10". */
  titulo: string
  /** "Caminar · 30 min · 3,2 km". */
  sub?: string
  boton?: string
  inactivo?: boolean
  alTocar?: () => void
  alto?: number
  children?: React.ReactNode
}

/** La tarjeta grande del día, al estilo de FitShow: una foto que ocupa todo, el día en grande y un solo botón. */
export const Portada: React.FC<Props> = (p) => {
  const c = useColores()
  const blanco = '#FFFFFF'
  return (
    <View
      style={{
        minHeight: p.alto ?? 300,
        borderRadius: RADIO.panel,
        overflow: 'hidden',
        padding: 20,
        justifyContent: 'flex-end',
        gap: 8,
        boxShadow: '0 10px 30px rgba(0,0,0,0.45)',
      }}
    >
      <Arte tipo={p.grupo} semilla={p.semilla} radio={RADIO.panel} velo={0.15} />
      {p.encima && (
        <View
          style={{
            position: 'absolute',
            top: 16,
            left: 16,
            backgroundColor: 'rgba(5,6,7,0.55)',
            borderRadius: RADIO.pastilla,
            paddingHorizontal: 12,
            paddingVertical: 5,
          }}
        >
          <Texto tam={13} peso="fuerte" color={blanco} style={{ letterSpacing: 1, textTransform: 'uppercase' }}>
            {p.encima}
          </Texto>
        </View>
      )}
      <Texto
        tam={40}
        peso="cifra"
        color={blanco}
        role="heading"
        style={{ textAlign: 'center', textTransform: 'uppercase', lineHeight: 42 }}
      >
        {p.titulo}
      </Texto>
      {p.sub && (
        <Texto tam={16} color="rgba(255,255,255,0.9)" style={{ textAlign: 'center' }}>
          {p.sub}
        </Texto>
      )}
      {p.children}
      {p.boton && p.alTocar && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={p.boton}
          accessibilityState={{ disabled: !!p.inactivo }}
          disabled={p.inactivo}
          onPress={p.alTocar}
          style={({ pressed }) => ({
            marginTop: 8,
            minHeight: 56,
            borderRadius: RADIO.control,
            backgroundColor: blanco,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: p.inactivo ? 0.5 : 1,
            transform: [{ scale: pressed ? 0.97 : 1 }],
          })}
        >
          <Texto tam={18} peso="fuerte" color={c.fondo}>
            {p.boton}
          </Texto>
        </Pressable>
      )}
    </View>
  )
}
