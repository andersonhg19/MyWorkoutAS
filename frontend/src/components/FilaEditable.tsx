import React, { useState } from 'react'

import { Pressable, View } from 'react-native'

import { RADIO, useColores } from '@tema'

import { Icono, NombreIcono } from './Icono'
import { Texto } from './Texto'

interface Props {
  texto: string
  detalle?: string
  /** Una segunda línea, más pequeña. */
  nota?: string
  colorDetalle?: string
  icono?: NombreIcono
  /** Cómo se anuncia la fila cuando se puede abrir para corregir. */
  etiqueta?: string
  /** Cómo se anuncia el botón de borrar: «Borrar el lunes 3». */
  borrar?: string
  alBorrar?: () => void
  /** El editor: aparece al tocar la fila. Recibe cómo cerrarla. */
  children?: (cerrar: () => void) => React.ReactNode
}

/** Una fila de un registro: se toca para corregirla y tiene su botón de borrar, siempre en el mismo sitio. */
export const FilaEditable: React.FC<Props> = (p) => {
  const c = useColores()
  const [abierta, setAbierta] = useState(false)
  const editable = !!p.children
  return (
    <View style={{ borderRadius: RADIO.control, backgroundColor: abierta ? c.hundido : 'transparent' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Pressable
          accessibilityRole={editable ? 'button' : undefined}
          accessibilityLabel={p.etiqueta ?? (p.detalle ? `${p.texto}: ${p.detalle}` : p.texto)}
          accessibilityState={editable ? { expanded: abierta } : undefined}
          disabled={!editable}
          onPress={() => setAbierta(!abierta)}
          style={({ pressed }) => ({
            flex: 1,
            minHeight: 48,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            paddingHorizontal: abierta ? 10 : 0,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          {p.icono && <Icono nombre={p.icono} color={c.tinta2} tam={22} />}
          <View style={{ flex: 1, gap: 2 }}>
            <Texto>{p.texto}</Texto>
            {p.nota && (
              <Texto tam="mini" color={c.tinta2}>
                {p.nota}
              </Texto>
            )}
          </View>
          {p.detalle && (
            <Texto color={p.colorDetalle ?? c.tinta2} style={{ flexShrink: 1, textAlign: 'right' }}>
              {p.detalle}
            </Texto>
          )}
          {editable && <Icono nombre="editar" color={c.tinta2} tam={18} />}
        </Pressable>
        {p.alBorrar && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={p.borrar}
            onPress={p.alBorrar}
            style={({ pressed }) => ({
              width: 44,
              height: 48,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <Icono nombre="borrar" color={c.tinta2} tam={20} />
          </Pressable>
        )}
      </View>
      {abierta && p.children && <View style={{ gap: 8, padding: 10 }}>{p.children(() => setAbierta(false))}</View>}
    </View>
  )
}
