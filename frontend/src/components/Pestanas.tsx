import React from 'react'

import { Pressable, ScrollView, View } from 'react-native'

import { RADIO, useColores } from '@tema'

import { Texto } from './Texto'

interface Props<V> {
  opciones: readonly (readonly [V, string])[]
  valor: V
  alElegir: (v: V) => void
  /** 1 = secciones de la pantalla (subrayadas); 2 = dentro de una sección (cápsula). */
  nivel?: 1 | 2
}

/** Pestañas dentro de una pantalla. Los filtros van en `Chips` o `Filtros`: aquí solo se cambia de sección. */
export const Pestanas = <V extends string>({ opciones, valor, alElegir, nivel = 1 }: Props<V>) => {
  const c = useColores()
  const primero = nivel === 1
  return (
    <ScrollView
      horizontal
      role="tablist"
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={
        primero
          ? { gap: 4, flexGrow: 1, borderBottomWidth: 1, borderBottomColor: c.linea }
          : { padding: 4, gap: 4, backgroundColor: c.superficie, borderRadius: RADIO.control, flexGrow: 1 }
      }
    >
      {opciones.map(([v, texto]) => {
        const si = v === valor
        return (
          <Pressable
            key={v}
            accessibilityRole="tab"
            accessibilityLabel={texto}
            accessibilityState={{ selected: si }}
            onPress={() => alElegir(v)}
            style={({ pressed }) => ({
              minHeight: 48,
              flexGrow: 1,
              paddingHorizontal: 14,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.7 : 1,
              ...(primero ? null : { borderRadius: RADIO.mini, backgroundColor: si ? c.hundido : 'transparent' }),
            })}
          >
            <Texto peso="fuerte" color={si ? (primero ? c.accion : c.tinta) : c.tinta2} numberOfLines={1}>
              {texto}
            </Texto>
            {primero && si && (
              <View
                style={{
                  position: 'absolute',
                  left: 10,
                  right: 10,
                  bottom: 0,
                  height: 3,
                  borderRadius: 2,
                  backgroundColor: c.accion,
                }}
              />
            )}
          </Pressable>
        )
      })}
    </ScrollView>
  )
}
