import React from 'react'

import { Pressable, PressableStateCallbackType, ScrollView, StyleProp, View, ViewStyle } from 'react-native'

import { RADIO, useColores } from '@tema'

import { Arte, GrupoFoto } from './Arte'
import { Mascota, Pose } from './Mascota'
import { Texto } from './Texto'

type Estado = PressableStateCallbackType & { hovered?: boolean }

interface Props {
  tipo: GrupoFoto
  titulo: string
  sub?: string
  /** Datos cortos en pastillas: "28 min", "●●○". */
  datos?: string[]
  /** Cinta arriba a la izquierda: "Recomendado", "Hoy". */
  marca?: string
  pose?: Pose
  alto?: number
  ancho?: number
  etiqueta?: string
  alTocar?: () => void
  style?: StyleProp<ViewStyle>
  children?: React.ReactNode
}

/** Tarjeta con portada ilustrada, al estilo de las rutinas de FitShow. */
export const Tarjeta: React.FC<Props> = (p) => {
  const contenido = (
    <>
      <Arte tipo={p.tipo} radio={RADIO.panel} semilla={p.titulo} />
      {p.pose && (
        <View style={{ position: 'absolute', right: 4, bottom: 0 }} pointerEvents="none">
          <Mascota pose={p.pose} tam={Math.round((p.alto ?? 176) * 0.62)} />
        </View>
      )}
      {p.marca && (
        <View
          style={{
            alignSelf: 'flex-start',
            backgroundColor: 'rgba(10,10,18,0.55)',
            borderRadius: RADIO.pastilla,
            paddingHorizontal: 12,
            paddingVertical: 4,
          }}
        >
          <Texto tam={13} peso="fuerte" color="#FFFFFF" style={{ letterSpacing: 1, textTransform: 'uppercase' }}>
            {p.marca}
          </Texto>
        </View>
      )}
      <View style={{ flex: 1 }} />
      <View style={{ gap: 4, paddingRight: p.pose ? 96 : 0 }}>
        <Texto
          tam={26}
          peso="cifra"
          color="#FFFFFF"
          style={{ textTransform: 'uppercase', lineHeight: 28 }}
          numberOfLines={2}
        >
          {p.titulo}
        </Texto>
        {p.sub && (
          <Texto tam={15} color="rgba(255,255,255,0.85)" numberOfLines={2}>
            {p.sub}
          </Texto>
        )}
        {p.datos && p.datos.length > 0 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
            {p.datos.map((d) => (
              <View
                key={d}
                style={{
                  backgroundColor: 'rgba(255,255,255,0.18)',
                  borderRadius: RADIO.pastilla,
                  paddingHorizontal: 10,
                  paddingVertical: 3,
                }}
              >
                <Texto tam={13} peso="fuerte" color="#FFFFFF">
                  {d}
                </Texto>
              </View>
            ))}
          </View>
        )}
      </View>
      {p.children}
    </>
  )
  const base: ViewStyle = {
    minHeight: p.alto ?? 176,
    width: p.ancho,
    borderRadius: RADIO.panel,
    padding: 18,
    overflow: 'hidden',
    gap: 8,
  }
  if (!p.alTocar) return <View style={[base, p.style]}>{contenido}</View>
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={p.etiqueta ?? [p.titulo, ...(p.datos ?? [])].join(', ')}
      onPress={p.alTocar}
      style={(e: Estado) => [
        base,
        {
          transform: [{ scale: e.pressed ? 0.97 : e.hovered ? 1.02 : 1 }],
          boxShadow: e.hovered ? '0 14px 32px rgba(0,0,0,0.45)' : '0 6px 18px rgba(0,0,0,0.35)',
        },
        p.style,
      ]}
    >
      {contenido}
    </Pressable>
  )
}

/** Fila horizontal deslizable de tarjetas. */
export const Carrusel: React.FC<React.PropsWithChildren> = ({ children }) => {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToAlignment="start"
      decelerationRate="fast"
      contentContainerStyle={{ gap: 12, paddingRight: 12 }}
    >
      {children}
    </ScrollView>
  )
}

/** Datos cortos en pastillas sobre fondo oscuro: "12 semanas", "4 días/sem". */
export const Pastillas: React.FC<{ datos: string[] }> = ({ datos }) => {
  const c = useColores()
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {datos.map((d) => (
        <View
          key={d}
          style={{
            backgroundColor: c.hundido,
            borderRadius: RADIO.pastilla,
            paddingHorizontal: 12,
            paddingVertical: 4,
          }}
        >
          <Texto tam={14} peso="fuerte">
            {d}
          </Texto>
        </View>
      ))}
    </View>
  )
}

interface PropsFila {
  tipo: GrupoFoto
  titulo: string
  sub?: string
  etiqueta?: string
  alTocar: () => void
}

/** La versión compacta de la tarjeta: una miniatura y dos líneas. Para listas largas sin saturar. */
export const FilaConArte: React.FC<PropsFila> = ({ tipo, titulo, sub, etiqueta, alTocar }) => {
  const c = useColores()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiqueta ?? titulo}
      onPress={alTocar}
      style={({ pressed }) => ({
        minHeight: 72,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        opacity: pressed ? 0.75 : 1,
        transform: [{ scale: pressed ? 0.98 : 1 }],
      })}
    >
      <View style={{ width: 60, height: 60, borderRadius: 16, overflow: 'hidden' }}>
        <Arte tipo={tipo} radio={16} sombra={false} semilla={titulo} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Texto peso="fuerte" numberOfLines={1}>
          {titulo}
        </Texto>
        {sub && (
          <Texto tam={14} color={c.tinta2} numberOfLines={2}>
            {sub}
          </Texto>
        )}
      </View>
      <Texto tam={22} color={c.tinta2}>
        ›
      </Texto>
    </Pressable>
  )
}
