import React, { useMemo } from 'react'

import { Pressable, View } from 'react-native'

import type { Limites } from '@cinta'
import { useT } from '@contextos/Idioma'
import { LIMITES_VISTA } from '@logica/entrenos'
import { Entreno, Topes, aplanar, duracionDe } from '@sesion'
import { useColores } from '@tema'

import { Boton } from './Boton'
import { Silueta, escalonesDe } from './Silueta'
import { Texto } from './Texto'

interface Props {
  entreno: Entreno
  limites?: Limites
  topes: Topes
  accion?: string
  destacada?: boolean
  alto?: number
  inactivo?: boolean
  alTocar?: () => void
  alQuitar?: () => void
  /** Abre el detalle: cada tramo, y cambiarlo si es de su plan. */
  alVer?: () => void
}

/** Lo que importa antes de subirse: cuánto dura, hasta qué velocidad e inclinación llega y qué forma tiene. */
export const FilaEntreno: React.FC<Props> = (p) => {
  const c = useColores()
  const t = useT()
  const { entreno, limites = LIMITES_VISTA, topes } = p
  const { tramos, recortado } = useMemo(() => aplanar(entreno, limites, topes), [entreno, limites, topes])
  const escalones = useMemo(() => escalonesDe(tramos), [tramos])
  const total = duracionDe(tramos)
  const velMax = Math.max(...tramos.map((x) => x.velocidad))
  const inclMax = Math.max(...tramos.map((x) => x.inclinacion))
  const quitar = p.alQuitar && (
    <Boton texto={t('comun.quitar', 'Quitar')} etiqueta={`Quitar ${entreno.name}`} clase="plano" alTocar={p.alQuitar} />
  )
  const accion = p.alTocar && p.accion && (
    <Boton
      texto={p.accion}
      etiqueta={p.destacada ? p.accion : `${p.accion} ${entreno.name}`}
      clase={p.destacada ? 'principal' : 'normal'}
      alto={p.destacada ? 60 : 48}
      inactivo={p.inactivo}
      alTocar={p.alTocar}
    />
  )
  const cabeza = (
    <>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
        <Texto tam={p.destacada ? 22 : 18} peso="fuerte" style={{ flexShrink: 1 }}>
          {entreno.name}
        </Texto>
        <Texto color={c.tinta2} style={{ flexShrink: 0 }}>
          {p.alVer ? `${Math.round(total / 60)} min  ›` : `${Math.round(total / 60)} min`}
        </Texto>
      </View>
      <Silueta escalones={escalones} total={total} alto={p.alto ?? 44} descripcion={`Perfil de ${entreno.name}`} />
    </>
  )
  return (
    <View style={{ gap: 10, paddingVertical: 6 }}>
      {p.alVer ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('entreno.ver', 'Ver {x}', { x: entreno.name })}
          onPress={p.alVer}
          style={({ pressed }) => ({ gap: 10, opacity: pressed ? 0.7 : 1 })}
        >
          {cabeza}
        </Pressable>
      ) : (
        cabeza
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <Texto tam={15} color={c.tinta2} style={{ flexShrink: 1 }}>
          {t('entreno.hasta', 'Hasta {v} km/h y {i} %', { v: velMax.toFixed(1), i: inclMax })}
          {recortado && `. ${t('entreno.ajustado', 'Ajustado a tus límites')}`}
        </Texto>
        {!p.destacada && (
          <View style={{ flexDirection: 'row' }}>
            {quitar}
            {accion}
          </View>
        )}
      </View>
      {p.destacada && accion}
    </View>
  )
}
