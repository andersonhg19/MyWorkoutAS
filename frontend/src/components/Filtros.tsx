import React, { useState } from 'react'

import { Modal, Pressable, ScrollView, View } from 'react-native'

import { useT } from '@contextos/Idioma'
import { RADIO, useColores } from '@tema'

import { Boton } from './Boton'
import { Degradado } from './Degradado'
import { Icono } from './Icono'
import { Texto } from './Texto'

/** 'todos' = ese filtro no está puesto. */
export const TODOS = 'todos'
export type Valores = Record<string, string>

export interface GrupoFiltro {
  clave: string
  rotulo: string
  opciones: readonly (readonly [string, string])[]
}

interface Props {
  grupos: GrupoFiltro[]
  valores: Valores
  alCambiar: (v: Valores) => void
  /** Cuántos resultados daría una combinación: el botón lo dice antes de aplicar, como Airbnb. */
  contar: (v: Valores) => number
  /** Singular y plural: «plan» / «planes». */
  nombre: readonly [string, string]
}

export const activos = (v: Valores) => Object.values(v).filter((x) => x !== TODOS).length

const Pildora: React.FC<{ texto: string; si: boolean; etiqueta: string; alTocar: () => void }> = ({
  texto,
  si,
  etiqueta,
  alTocar,
}) => {
  const c = useColores()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityState={{ selected: si }}
      onPress={alTocar}
      style={({ pressed }) => ({
        minHeight: 44,
        paddingHorizontal: 16,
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
      <Texto tam={15} peso="fuerte" color={si ? c.sobreAccion : c.tinta}>
        {texto}
      </Texto>
    </Pressable>
  )
}

/** Un solo botón «Filtros» que abre una hoja con todos; debajo, lo que está puesto, con una ✕ para quitarlo. */
export const Filtros: React.FC<Props> = ({ grupos, valores, alCambiar, contar, nombre }) => {
  const c = useColores()
  const t = useT()
  const [abierta, setAbierta] = useState(false)
  const [borrador, setBorrador] = useState<Valores>(valores)
  const n = activos(valores)
  const abrir = () => {
    setBorrador(valores)
    setAbierta(true)
  }
  const cuantos = contar(borrador)
  const puestos = grupos.flatMap((g) => {
    const v = valores[g.clave]
    const o = g.opciones.find(([x]) => x === v)
    return v && v !== TODOS && o ? [{ g, texto: o[1] }] : []
  })
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={n ? t('filtros.abrir_n', 'Filtros, {n} puestos', { n }) : t('filtros.abrir', 'Filtros')}
          onPress={abrir}
          style={({ pressed }) => ({
            minHeight: 44,
            paddingHorizontal: 18,
            borderRadius: RADIO.pastilla,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            borderWidth: 1.5,
            borderColor: n ? c.accion : c.bordeCampo,
            backgroundColor: c.superficie,
            transform: [{ scale: pressed ? 0.95 : 1 }],
          })}
        >
          <Icono nombre="filtros" color={c.tinta} tam={20} />
          <Texto peso="fuerte">{t('filtros.titulo', 'Filtros')}</Texto>
          {n > 0 && (
            <View
              style={{
                minWidth: 24,
                height: 24,
                borderRadius: 12,
                backgroundColor: c.accion,
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: 6,
              }}
            >
              <Texto tam={13} peso="fuerte" color={c.sobreAccion}>
                {String(n)}
              </Texto>
            </View>
          )}
        </Pressable>
        {puestos.map(({ g, texto }) => (
          <Pressable
            key={g.clave}
            accessibilityRole="button"
            accessibilityLabel={t('filtros.quitar', 'Quitar filtro {f}', { f: texto })}
            onPress={() => alCambiar({ ...valores, [g.clave]: TODOS })}
            style={{
              minHeight: 44,
              paddingHorizontal: 14,
              borderRadius: RADIO.pastilla,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              backgroundColor: c.hundido,
            }}
          >
            <Texto tam="nota" peso="fuerte">
              {texto}
            </Texto>
            <Icono nombre="cerrar" color={c.tinta2} tam={16} />
          </Pressable>
        ))}
      </View>
      <Modal visible={abierta} transparent animationType="slide" onRequestClose={() => setAbierta(false)}>
        <View style={{ flex: 1, justifyContent: 'flex-end' }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('filtros.cerrar', 'Cerrar filtros')}
            onPress={() => setAbierta(false)}
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: c.telon }}
          />
          <View
            accessibilityViewIsModal
            style={{
              maxHeight: '88%',
              width: '100%',
              maxWidth: 640,
              alignSelf: 'center',
              backgroundColor: c.superficie,
              borderTopLeftRadius: RADIO.panel,
              borderTopRightRadius: RADIO.panel,
              paddingTop: 10,
            }}
          >
            <View style={{ alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: c.linea }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12 }}>
              <Texto tam="titulo" peso="fuerte" style={{ flex: 1 }} nivel={2}>
                {t('filtros.titulo', 'Filtros')}
              </Texto>
              <Boton texto={t('filtros.listo', 'Cerrar')} clase="plano" alto={44} alTocar={() => setAbierta(false)} />
            </View>
            <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 12, gap: 22 }}>
              {grupos.map((g) => (
                <View key={g.clave} style={{ gap: 10 }}>
                  <Texto
                    tam="nota"
                    peso="fuerte"
                    color={c.tinta2}
                    style={{ textTransform: 'uppercase', letterSpacing: 1 }}
                  >
                    {g.rotulo}
                  </Texto>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {g.opciones.map(([v, texto]) => {
                      const si = (borrador[g.clave] ?? TODOS) === v
                      return (
                        <Pildora
                          key={v}
                          texto={texto}
                          si={si}
                          etiqueta={`${g.rotulo}: ${texto}`}
                          alTocar={() => setBorrador({ ...borrador, [g.clave]: si ? TODOS : v })}
                        />
                      )
                    })}
                  </View>
                </View>
              ))}
            </ScrollView>
            <View
              style={{
                flexDirection: 'row',
                gap: 12,
                alignItems: 'center',
                padding: 16,
                paddingBottom: 28,
                borderTopWidth: 1,
                borderTopColor: c.hundido,
              }}
            >
              <Boton
                texto={t('filtros.borrar', 'Borrar todo')}
                clase="plano"
                inactivo={!activos(borrador)}
                alTocar={() => setBorrador(Object.fromEntries(grupos.map((g) => [g.clave, TODOS])))}
              />
              <Boton
                texto={
                  cuantos
                    ? t('filtros.mostrar', 'Mostrar {n} {cosa}', {
                        n: cuantos,
                        cosa: cuantos === 1 ? nombre[0] : nombre[1],
                      })
                    : t('filtros.nada', 'Sin resultados')
                }
                clase="principal"
                inactivo={!cuantos}
                style={{ flex: 1 }}
                alTocar={() => {
                  alCambiar(borrador)
                  setAbierta(false)
                }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  )
}
