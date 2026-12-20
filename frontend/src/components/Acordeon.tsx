import React, { useEffect, useRef, useState } from 'react'

import { Animated, Easing, Pressable, View } from 'react-native'

import { useMenosMovimiento } from '@hooks/useMenosMovimiento'
import { RADIO, useColores } from '@tema'

import { Aparecer } from './Aparecer'
import { Icono } from './Icono'
import { Texto } from './Texto'

interface Props {
  titulo: string
  /** Lo elegido, en una línea: se ve sin abrir. */
  resumen?: string
  abierto?: boolean
  /** Sin marco propio: para ir dentro de un Panel. */
  plano?: boolean
}

/** Lo que se usa poco va cerrado y dice en una línea lo que tiene adentro: menos ruido sin esconder nada. */
export const Acordeon: React.FC<React.PropsWithChildren<Props>> = ({ titulo, resumen, abierto, plano, children }) => {
  const c = useColores()
  const menos = useMenosMovimiento()
  const [si, setSi] = useState(!!abierto)
  const giro = useRef(new Animated.Value(si ? 1 : 0)).current
  useEffect(() => {
    Animated.timing(giro, {
      toValue: si ? 1 : 0,
      duration: menos ? 0 : 200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start()
  }, [si, giro, menos])
  const cabeza = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={resumen ? `${titulo}: ${resumen}` : titulo}
      accessibilityState={{ expanded: si }}
      onPress={() => setSi((x) => !x)}
      style={({ pressed }) => ({
        minHeight: 52,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Texto peso="fuerte">{titulo}</Texto>
        {resumen && !si && (
          <Texto tam="nota" color={c.tinta2} numberOfLines={1}>
            {resumen}
          </Texto>
        )}
      </View>
      <Animated.View
        style={{ transform: [{ rotate: giro.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '90deg'] }) }] }}
      >
        <Icono nombre="chevron" color={c.tinta2} tam={22} />
      </Animated.View>
    </Pressable>
  )
  const cuerpo = si && (
    <Aparecer desde={8} dura={220} style={{ gap: 14 }}>
      {children}
    </Aparecer>
  )
  if (plano) {
    return (
      <View style={{ gap: 8 }}>
        {cabeza}
        {cuerpo}
      </View>
    )
  }
  return (
    <View
      style={{
        backgroundColor: c.superficie,
        borderRadius: RADIO.panel,
        paddingHorizontal: 20,
        paddingVertical: 8,
        paddingBottom: si ? 20 : 8,
        gap: 8,
        borderWidth: 1,
        borderColor: c.borde,
      }}
    >
      {cabeza}
      {cuerpo}
    </View>
  )
}
