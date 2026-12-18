import React, { useEffect, useRef } from 'react'

import { Animated, Pressable, ScrollView, StyleProp, TextInput, TextInputProps, View, ViewStyle } from 'react-native'

import { FUENTE, RADIO, useColores } from '@tema'

import { Aparecer } from './Aparecer'
import { Boton } from './Boton'
import { Degradado } from './Degradado'
import { Texto } from './Texto'

type Hijos = React.PropsWithChildren<{
  titulo?: string
  style?: StyleProp<ViewStyle>
  /** Con fondo en degradado: para lo más importante de la pantalla. */
  destacado?: boolean
}>

/** Aparece subiendo un poco. Sin animaciones si la persona las desactivó en su sistema. */
const useEntrada = () => {
  const valor = useRef(new Animated.Value(0)).current
  useEffect(() => {
    const quieto = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (quieto) return valor.setValue(1)
    Animated.timing(valor, { toValue: 1, duration: 380, useNativeDriver: false }).start()
  }, [valor])
  return {
    opacity: valor,
    transform: [{ translateY: valor.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }],
  }
}

export const Panel: React.FC<Hijos> = ({ titulo, style, destacado, children }) => {
  const c = useColores()
  const entrada = useEntrada()
  return (
    <Animated.View
      style={[
        {
          backgroundColor: c.superficie,
          borderRadius: RADIO.panel,
          padding: 20,
          gap: 14,
          borderWidth: 1,
          borderColor: 'rgba(255, 255, 255, 0.07)',
          overflow: 'hidden',
        },
        entrada,
        style,
      ]}
    >
      {destacado && <Degradado colores={c.degradado} opacidad={0.22} radio={RADIO.panel} />}
      {titulo && (
        <Texto tam={20} peso="fuerte" role="heading">
          {titulo}
        </Texto>
      )}
      {children}
    </Animated.View>
  )
}

interface PropsPagina {
  titulo: string
  /** En subpantallas: vuelve a la anterior. */
  alVolver?: { texto: string; ir: () => void }
  ancho?: number
}
/** Dónde iba el scroll de cada pantalla: al volver de un detalle, la lista sigue donde estaba. */
const scrolls = new Map<string, number>()

export const Pagina: React.FC<React.PropsWithChildren<PropsPagina>> = ({ titulo, alVolver, ancho = 720, children }) => {
  const c = useColores()
  const clave = `${globalThis.location?.hash ?? ''}|${titulo}`
  const ref = useRef<ScrollView>(null)
  const pendiente = useRef(scrolls.get(clave) ?? 0)
  return (
    <ScrollView
      ref={ref}
      style={{ backgroundColor: c.fondo }}
      scrollEventThrottle={200}
      onScroll={(e) => scrolls.set(clave, e.nativeEvent.contentOffset.y)}
      onContentSizeChange={(_, alto) => {
        /* Vuelve al punto de antes en cuanto el contenido alcanza esa altura. */
        if (pendiente.current > 0 && alto > pendiente.current) {
          ref.current?.scrollTo({ y: pendiente.current, animated: false })
          pendiente.current = 0
        }
      }}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: 16, gap: 16, width: '100%', maxWidth: ancho, alignSelf: 'center' }}
    >
      <View style={{ gap: 4 }}>
        {alVolver && (
          <Boton
            texto={`‹ ${alVolver.texto}`}
            clase="plano"
            alTocar={alVolver.ir}
            style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }}
          />
        )}
        <Texto tam={34} peso="fuerte" role="heading">
          {titulo}
        </Texto>
        <View style={{ width: 56, height: 5, borderRadius: 3, overflow: 'hidden' }}>
          <Degradado colores={c.degradado} />
        </View>
      </View>
      {/* Cada bloque entra un poco después del anterior: la pantalla se arma en cascada, como en las apps nativas. */}
      {React.Children.map(children, (hijo, i) =>
        hijo ? (
          <Aparecer tras={Math.min(i, 6) * 45} desde={12} dura={280}>
            {hijo}
          </Aparecer>
        ) : (
          hijo
        ),
      )}
    </ScrollView>
  )
}

export const Aviso: React.FC<{ texto: string | null | undefined }> = ({ texto }) => {
  const c = useColores()
  if (!texto) return null
  return (
    <Texto role="alert" color={c.aviso}>
      {texto}
    </Texto>
  )
}

interface PropsContador {
  rotulo: string
  valor: number
  unidad: string
  min: number
  max: number
  paso?: number
  alCambiar: (v: number) => void
}
export const Contador: React.FC<PropsContador> = ({ rotulo, valor, unidad, min, max, paso = 1, alCambiar }) => {
  const boton = (texto: string, accion: string, v: number) => (
    <Boton
      texto={texto}
      etiqueta={`${accion} ${rotulo.toLowerCase()}`}
      inactivo={v < min || v > max}
      alTocar={() => alCambiar(v)}
      alto={48}
      style={{ width: 48, paddingHorizontal: 0 }}
    />
  )
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
      accessible={false}
      accessibilityLabel={`${rotulo}: ${valor} ${unidad}`.trim()}
    >
      <Texto style={{ flex: 1 }}>{rotulo}</Texto>
      {boton('−', 'Bajar', Number((valor - paso).toFixed(1)))}
      <Texto peso="fuerte" style={{ width: 84, textAlign: 'center' }} accessibilityLiveRegion="polite">
        {`${valor} ${unidad}`.trim()}
      </Texto>
      {boton('+', 'Subir', Number((valor + paso).toFixed(1)))}
    </View>
  )
}

interface PropsCampo extends TextInputProps {
  rotulo: string
}
export const Campo: React.FC<PropsCampo> = ({ rotulo, ...resto }) => {
  const c = useColores()
  return (
    <View style={{ gap: 6 }}>
      <Texto tam={16} color={c.tinta2}>
        {rotulo}
      </Texto>
      <TextInput
        accessibilityLabel={rotulo}
        {...resto}
        style={{
          minHeight: 52,
          paddingHorizontal: 14,
          borderRadius: RADIO.control,
          borderWidth: 1,
          borderColor: c.linea,
          backgroundColor: c.fondo,
          color: c.tinta,
          fontFamily: FUENTE.texto,
          fontSize: 18,
        }}
      />
    </View>
  )
}

interface PropsOpciones<V> {
  rotulo?: string
  opciones: readonly (readonly [V, string])[]
  /** Varias elegidas a la vez si es una lista. */
  valor: V | readonly V[] | undefined
  alElegir: (v: V) => void
}
export const Opciones = <V extends string | number | boolean>(p: PropsOpciones<V>) => {
  const c = useColores()
  const elegida = (v: V) => (Array.isArray(p.valor) ? p.valor.includes(v) : p.valor === v)
  return (
    <View style={{ gap: 8 }} accessibilityLabel={p.rotulo}>
      {p.rotulo && (
        <Texto tam={16} color={c.tinta2}>
          {p.rotulo}
        </Texto>
      )}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {p.opciones.map(([v, texto]) => (
          <Boton
            key={String(v)}
            texto={texto}
            etiqueta={p.rotulo ? `${p.rotulo}: ${texto}` : texto}
            elegido={elegida(v)}
            tam={16}
            alto={48}
            alTocar={() => p.alElegir(v)}
          />
        ))}
      </View>
    </View>
  )
}

interface PropsFila {
  texto: string
  detalle?: string
  alTocar?: () => void
}
export const Fila: React.FC<PropsFila> = ({ texto, detalle, alTocar }) => {
  const c = useColores()
  return (
    <Pressable
      accessibilityRole={alTocar ? 'button' : undefined}
      accessibilityLabel={detalle ? `${texto}: ${detalle}` : texto}
      disabled={!alTocar}
      onPress={alTocar}
      style={({ pressed }) => ({
        minHeight: 52,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Texto style={{ flex: 1 }} numberOfLines={2}>
        {texto}
      </Texto>
      {detalle !== undefined && (
        <Texto color={c.tinta2} style={{ flexShrink: 1, textAlign: 'right' }} numberOfLines={2}>
          {detalle}
        </Texto>
      )}
      {alTocar && <Texto color={c.tinta2}>›</Texto>}
    </Pressable>
  )
}

export const Barra: React.FC<{ parte: number; descripcion: string }> = ({ parte, descripcion }) => {
  const c = useColores()
  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={descripcion}
      style={{ height: 12, borderRadius: 6, backgroundColor: c.hundido, overflow: 'hidden' }}
    >
      <View style={{ height: 12, width: `${Math.min(1, parte) * 100}%`, backgroundColor: c.accion }} />
    </View>
  )
}
