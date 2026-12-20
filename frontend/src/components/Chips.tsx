import React from 'react'

import { Pressable, ScrollView, View } from 'react-native'

import { RADIO, useColores } from '@tema'

import { Degradado } from './Degradado'
import { Texto } from './Texto'

interface Props<V> {
  rotulo?: string
  /** Para anunciar cada opción cuando el rótulo se ve en otra parte. */
  etiqueta?: string
  opciones: readonly (readonly [V, string])[]
  valor: V
  alElegir: (v: V) => void
}

/** Filtros en una sola fila que se desliza: el elegido va en degradado. Ocupa poco y no salta de línea. */
export const Chips = <V extends string | number>({
  rotulo,
  etiqueta = rotulo,
  opciones,
  valor,
  alElegir,
}: Props<V>) => {
  const c = useColores()
  return (
    <View style={{ gap: 8 }}>
      {rotulo && (
        <Texto tam="nota" peso="fuerte" color={c.tinta2} style={{ textTransform: 'uppercase', letterSpacing: 1 }}>
          {rotulo}
        </Texto>
      )}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 8 }}>
        {opciones.map(([v, texto]) => {
          const si = v === valor
          return (
            <Pressable
              key={String(v)}
              accessibilityRole="button"
              accessibilityLabel={etiqueta ? `${etiqueta}: ${texto}` : texto}
              accessibilityState={{ selected: si }}
              onPress={() => alElegir(v)}
              style={({ pressed }) => ({
                minHeight: 44,
                paddingHorizontal: 18,
                borderRadius: RADIO.pastilla,
                justifyContent: 'center',
                overflow: 'hidden',
                backgroundColor: si ? 'transparent' : c.hundido,
                borderWidth: 1,
                borderColor: si ? 'transparent' : c.linea,
                transform: [{ scale: pressed ? 0.95 : 1 }],
              })}
            >
              {si && <Degradado colores={c.degradado} radio={RADIO.pastilla} />}
              <Texto tam="nota" peso="fuerte" color={si ? c.sobreAccion : c.tinta}>
                {texto}
              </Texto>
            </Pressable>
          )
        })}
      </ScrollView>
    </View>
  )
}
