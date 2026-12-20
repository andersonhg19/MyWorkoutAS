import React from 'react'

import { Modal, Pressable, ScrollView, View } from 'react-native'

import { useT } from '@contextos/Idioma'
import { RADIO, useColores } from '@tema'

import { Boton } from './Boton'
import { Texto } from './Texto'

/** Ventana que sube desde abajo: para ver o decidir algo sin salir de la pantalla. */
export const Hoja: React.FC<React.PropsWithChildren<{ abierta: boolean; titulo: string; alCerrar: () => void }>> = ({
  abierta,
  titulo,
  alCerrar,
  children,
}) => {
  const c = useColores()
  const t = useT()
  return (
    <Modal visible={abierta} transparent animationType="slide" onRequestClose={alCerrar}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('hoja.fuera', 'Cerrar ventana')}
          onPress={alCerrar}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: c.telon }}
        />
        <View
          accessibilityViewIsModal
          style={{
            maxHeight: '92%',
            width: '100%',
            maxWidth: 560,
            alignSelf: 'center',
            backgroundColor: c.superficie,
            borderTopLeftRadius: RADIO.panel,
            borderTopRightRadius: RADIO.panel,
            paddingTop: 10,
          }}
        >
          <View style={{ alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: c.linea }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 6, paddingTop: 8 }}>
            <Texto tam="titulo" peso="fuerte" style={{ flex: 1 }} nivel={2}>
              {titulo}
            </Texto>
            <Boton
              texto=""
              icono="cerrar"
              etiqueta={t('comun.cerrar', 'Cerrar')}
              clase="plano"
              alto={48}
              alTocar={alCerrar}
            />
          </View>
          <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 8, paddingBottom: 28, gap: 16 }}>
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}
