import React from 'react'

import { Pressable, ScrollView, StyleProp, TextInput, TextInputProps, View, ViewStyle } from 'react-native'

import { FUENTE, RADIO, useColores } from '@tema'

import { Boton } from './Boton'
import { Texto } from './Texto'

type Hijos = React.PropsWithChildren<{ titulo?: string; style?: StyleProp<ViewStyle> }>

export const Panel: React.FC<Hijos> = ({ titulo, style, children }) => {
  const c = useColores()
  return (
    <View style={[{ backgroundColor: c.superficie, borderRadius: RADIO.panel, padding: 20, gap: 14 }, style]}>
      {titulo && (
        <Texto tam={20} peso="fuerte" role="heading">
          {titulo}
        </Texto>
      )}
      {children}
    </View>
  )
}

interface PropsPagina {
  titulo: string
  /** En subpantallas: vuelve a la anterior. */
  alVolver?: { texto: string; ir: () => void }
  ancho?: number
}
export const Pagina: React.FC<React.PropsWithChildren<PropsPagina>> = ({ titulo, alVolver, ancho = 720, children }) => {
  const c = useColores()
  return (
    <ScrollView
      style={{ backgroundColor: c.fondo }}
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
        <Texto tam={32} peso="fuerte" role="heading">
          {titulo}
        </Texto>
      </View>
      {children}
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
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Texto style={{ flex: 1 }}>{rotulo}</Texto>
      {boton('−', 'Bajar', Number((valor - paso).toFixed(1)))}
      <Texto peso="fuerte" style={{ width: 84, textAlign: 'center' }}>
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
