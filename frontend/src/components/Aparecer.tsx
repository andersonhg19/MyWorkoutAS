import React, { useEffect, useRef } from 'react'

import { Animated, Easing, StyleProp, ViewStyle } from 'react-native'

import { useMenosMovimiento } from '@hooks/useMenosMovimiento'

interface Props {
  /** Retraso en ms, para entradas escalonadas. */
  tras?: number
  /** Desde dónde sube, en px. */
  desde?: number
  dura?: number
  style?: StyleProp<ViewStyle>
  /** Bloque de una página: si queda vacío, no deja hueco. */
  bloque?: boolean
}

/** Entra con un desvanecido y un pequeño ascenso: la transición de las apps nativas, sin librerías. */
export const Aparecer: React.FC<React.PropsWithChildren<Props>> = ({
  tras = 0,
  desde = 14,
  dura = 320,
  style,
  bloque,
  children,
}) => {
  const menos = useMenosMovimiento()
  const v = useRef(new Animated.Value(0)).current
  useEffect(() => {
    const a = Animated.timing(v, {
      toValue: 1,
      duration: dura,
      delay: tras,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    })
    a.start()
    return () => a.stop()
  }, [v, tras, dura])
  const marca = bloque ? { dataSet: { bloque: '' } } : null
  if (menos)
    return (
      <Animated.View {...marca} style={style}>
        {children}
      </Animated.View>
    )
  return (
    <Animated.View
      {...marca}
      style={[
        style,
        {
          opacity: v,
          transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [desde, 0] }) }],
        },
      ]}
    >
      {children}
    </Animated.View>
  )
}
