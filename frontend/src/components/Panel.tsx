import React, { useEffect, useRef, useState } from 'react'

import { Pressable, ScrollView, StyleProp, TextInput, TextInputProps, View, ViewStyle } from 'react-native'

import { useT } from '@contextos/Idioma'
import { ESPACIO, FUENTE, RADIO, useColores } from '@tema'

import { Aparecer } from './Aparecer'
import { Boton } from './Boton'
import { Degradado } from './Degradado'
import { Icono, NombreIcono } from './Icono'
import { Mascota, Pose } from './Mascota'
import { Texto } from './Texto'

type Hijos = React.PropsWithChildren<{
  titulo?: string
  style?: StyleProp<ViewStyle>
  /** Con fondo en degradado: para lo más importante de la pantalla. */
  destacado?: boolean
}>

export const Panel: React.FC<Hijos> = ({ titulo, style, destacado, children }) => {
  const c = useColores()
  return (
    <View
      style={[
        {
          backgroundColor: c.superficie,
          borderRadius: RADIO.panel,
          padding: ESPACIO.xl,
          gap: 14,
          borderWidth: 1,
          borderColor: c.borde,
          overflow: 'hidden',
        },
        style,
      ]}
    >
      {destacado && <Degradado colores={c.degradado} opacidad={0.22} radio={RADIO.panel} />}
      {titulo && (
        <Texto tam="destacado" peso="fuerte" nivel={2}>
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
  /** Chadacami asoma junto al título. */
  pose?: Pose
}
/** Dónde iba el scroll de cada pantalla: al volver de un detalle, la lista sigue donde estaba. */
const scrolls = new Map<string, number>()

export const Pagina: React.FC<React.PropsWithChildren<PropsPagina>> = ({
  titulo,
  alVolver,
  ancho = 720,
  pose,
  children,
}) => {
  const c = useColores()
  const t = useT()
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
            texto={alVolver.texto}
            etiqueta={t('comun.volver_a', 'Volver a {x}', { x: alVolver.texto })}
            icono="atras"
            clase="plano"
            alTocar={alVolver.ir}
            style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }}
          />
        )}
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: ESPACIO.m }}>
          <View style={{ flex: 1, gap: ESPACIO.xs }}>
            <Texto tam="pagina" peso="fuerte" nivel={1}>
              {titulo}
            </Texto>
            <View style={{ width: 56, height: 5, borderRadius: 3, overflow: 'hidden' }}>
              <Degradado colores={c.degradado} />
            </View>
          </View>
          {pose && <Mascota pose={pose} tam={64} />}
        </View>
      </View>
      {/* Cada bloque entra un poco después del anterior: la pantalla se arma en cascada, como en las apps nativas. */}
      {/* Un bloque que no muestra nada (un aviso sin texto) no ocupa lugar: lo quita la regla de index.html. */}
      {React.Children.map(children, (hijo, i) =>
        hijo ? (
          <Aparecer tras={Math.min(i, 6) * 45} desde={12} dura={280} bloque style={{ gap: 16 }}>
            {hijo}
          </Aparecer>
        ) : (
          hijo
        ),
      )}
    </ScrollView>
  )
}

type TipoAviso = 'error' | 'aviso' | 'info' | 'exito'
const ICONO_AVISO: Record<TipoAviso, NombreIcono> = {
  error: 'alerta',
  aviso: 'info',
  info: 'info',
  exito: 'check',
}
interface PropsAviso {
  texto: string | null | undefined
  /** Qué tan serio es: cambia el color y el ícono, y cómo lo anuncia el lector de pantalla. */
  tipo?: TipoAviso
  accion?: { texto: string; alTocar: () => void }
}
export const Aviso: React.FC<PropsAviso> = ({ texto, tipo = 'aviso', accion }) => {
  const c = useColores()
  if (!texto) return null
  const color = { error: c.error, aviso: c.aviso, info: c.tinta2, exito: c.accion }[tipo]
  return (
    <View style={{ gap: ESPACIO.xs }}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ paddingTop: 2 }}>
          <Icono nombre={ICONO_AVISO[tipo]} color={color} tam={20} />
        </View>
        <Texto role={tipo === 'error' || tipo === 'aviso' ? 'alert' : 'status'} color={color} style={{ flex: 1 }}>
          {texto}
        </Texto>
      </View>
      {accion && <Boton texto={accion.texto} alto={48} alTocar={accion.alTocar} style={{ alignSelf: 'flex-start' }} />}
    </View>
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
/** Cada cuánto avanza al mantener pulsado. */
const REPITE_MS = 110
/** − / + con el valor en medio. Mantener pulsado avanza rápido y avisa una sola vez, al soltar. */
export const Contador: React.FC<PropsContador> = ({ rotulo, valor, unidad, min, max, paso = 1, alCambiar }) => {
  const [mano, setMano] = useState<number | null>(null)
  const yendo = useRef<{ reloj: ReturnType<typeof setInterval>; v: number } | null>(null)
  useEffect(() => () => clearInterval(yendo.current?.reloj), [])
  const ver = mano ?? valor
  const mas = (v: number, signo: 1 | -1) => Number((v + signo * paso).toFixed(1))
  const soltar = () => {
    if (!yendo.current) return
    clearInterval(yendo.current.reloj)
    const { v } = yendo.current
    yendo.current = null
    setMano(null)
    if (v !== valor) alCambiar(v)
  }
  const mantener = (signo: 1 | -1) => {
    const x = {
      v: valor,
      reloj: setInterval(() => {
        const sig = mas(x.v, signo)
        if (sig < min || sig > max) return
        x.v = sig
        setMano(sig)
      }, REPITE_MS),
    }
    yendo.current = x
  }
  const boton = (texto: string, accion: string, signo: 1 | -1) => {
    const v = mas(valor, signo)
    return (
      <Boton
        texto={texto}
        etiqueta={`${accion} ${rotulo.toLowerCase()}`}
        inactivo={v < min || v > max}
        alTocar={() => alCambiar(v)}
        alMantener={() => mantener(signo)}
        alSoltar={soltar}
        alto={48}
        tam={22}
        style={{ width: 48, paddingHorizontal: 0 }}
      />
    )
  }
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
      accessible={false}
      accessibilityLabel={`${rotulo}: ${ver} ${unidad}`.trim()}
    >
      <Texto style={{ flex: 1 }}>{rotulo}</Texto>
      {boton('−', 'Bajar', -1)}
      <Texto peso="fuerte" style={{ width: 84, textAlign: 'center' }} accessibilityLiveRegion="polite">
        {`${ver} ${unidad}`.trim()}
      </Texto>
      {boton('+', 'Subir', 1)}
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
      <Texto tam="nota" color={c.tinta2}>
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
          borderColor: c.bordeCampo,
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
        <Texto tam="nota" color={c.tinta2}>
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
  icono?: NombreIcono
  alTocar?: () => void
}
export const Fila: React.FC<PropsFila> = ({ texto, detalle, icono, alTocar }) => {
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
      {icono && (
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: RADIO.mini,
            backgroundColor: c.hundido,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icono nombre={icono} color={c.accion} tam={20} />
        </View>
      )}
      <Texto style={{ flex: 1 }} numberOfLines={2}>
        {texto}
      </Texto>
      {detalle !== undefined && (
        <Texto color={c.tinta2} style={{ flexShrink: 1, textAlign: 'right' }} numberOfLines={2}>
          {detalle}
        </Texto>
      )}
      {alTocar && <Icono nombre="chevron" color={c.tinta2} tam={20} />}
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
      <View
        style={{ height: 12, width: `${Math.max(0, Math.min(1, parte)) * 100}%`, borderRadius: 6, overflow: 'hidden' }}
      >
        <Degradado colores={c.degradado} />
      </View>
    </View>
  )
}
