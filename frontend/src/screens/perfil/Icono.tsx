import React, { useEffect, useState } from 'react'

import { Image, Linking, View } from 'react-native'

import { Acordeon } from '@componentes/Acordeon'
import { Boton } from '@componentes/Boton'
import { Copiable, PasoGuia, Toque } from '@componentes/Guia'
import { Pagina, Panel } from '@componentes/Panel'
import { Texto } from '@componentes/Texto'
import { useT } from '@contextos/Idioma'
import { useColores } from '@tema'
import { Sistema, alPoderInstalar, enlaceBluefy, instalar, sePuedeInstalar, sistema } from '@utils/instalar'

import type { Volver } from './CintaYPulso'

const Fila: React.FC<React.PropsWithChildren> = ({ children }) => (
  <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>{children}</View>
)

/** iPhone: un atajo de una sola acción que abre la app en Bluefy, puesto en la pantalla de inicio. */
const GuiaIphone: React.FC<{ origen: string }> = ({ origen }) => {
  const t = useT()
  const c = useColores()
  return (
    <Panel>
      <Texto color={c.tinta2}>
        {t(
          'icono.por_que',
          'Safari no maneja la cinta, así que el ícono debe abrir Bluefy. Se hace con un atajo de una sola acción.',
        )}
      </Texto>
      <PasoGuia n={1} titulo={t('icono.p1', 'Copia el enlace del ícono')}>
        <Copiable rotulo={t('icono.copiar', 'Copiar enlace')} valor={enlaceBluefy(origen)} />
      </PasoGuia>
      <PasoGuia n={2} titulo={t('icono.p2', 'Crea el atajo')}>
        <Fila>
          <Toque texto="Atajos" />
          <Toque texto="+" />
          <Toque texto={t('icono.abrir_url', 'Abrir URL')} />
        </Fila>
        <Texto tam={14} color={c.tinta2}>
          {t('icono.pegar', 'Pega el enlace en la acción. Nada más.')}
        </Texto>
        <Boton
          texto={t('reloj.abrir_atajos', 'Abrir Atajos')}
          clase="plano"
          alTocar={() => void Linking.openURL('shortcuts://')}
        />
      </PasoGuia>
      <PasoGuia n={3} titulo={t('icono.p3', 'Ponlo en tu pantalla de inicio')}>
        <Fila>
          <Toque texto={t('icono.compartir', 'Compartir')} />
          <Toque texto={t('icono.agregar', 'Agregar a pantalla de inicio')} fuerte />
        </Fila>
        <Texto tam={14} color={c.tinta2}>
          {t('icono.imagen', 'Nombre: MyWorkoutAS. Para la imagen, guarda antes este ícono en tus fotos:')}
        </Texto>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Image
            source={{ uri: '/icono-512.png' }}
            accessibilityLabel={t('icono.el_icono', 'Ícono de MyWorkoutAS')}
            style={{ width: 64, height: 64, borderRadius: 14 }}
          />
          <Boton
            texto={t('icono.ver', 'Abrir el ícono')}
            clase="plano"
            alTocar={() => void Linking.openURL(`${origen}/icono-512.png`)}
          />
        </View>
      </PasoGuia>
      <PasoGuia n={4} titulo={t('icono.p4', 'En Bluefy, pantalla completa')} ultimo>
        <Fila>
          <Toque texto="≡" />
          <Toque texto="Enable full screen mode" />
        </Fila>
        <Texto tam={14} color={c.tinta2}>
          {t('icono.aviso_atajos', 'Al tocar el ícono, iOS muestra un segundo el aviso de Atajos arriba. Es normal.')}
        </Texto>
      </PasoGuia>
    </Panel>
  )
}

/** Android: Chrome instala la web como app y sigue manejando la cinta. */
const GuiaAndroid: React.FC = () => {
  const t = useT()
  const c = useColores()
  const [puede, setPuede] = useState(sePuedeInstalar())
  const [lista, setLista] = useState(false)
  useEffect(() => alPoderInstalar(setPuede), [])
  return (
    <Panel>
      {puede && (
        <Boton
          texto={t('icono.instalar', 'Instalar MyWorkoutAS')}
          clase="principal"
          alto={60}
          alTocar={() =>
            void instalar().then((si) => {
              setPuede(false)
              setLista(si)
            })
          }
        />
      )}
      {lista && <Texto peso="fuerte">{t('icono.lista', '¡Listo! Ya está en tu pantalla de inicio.')}</Texto>}
      {!puede && !lista && (
        <PasoGuia n={1} titulo={t('icono.android', 'En Chrome')} ultimo>
          <Fila>
            <Toque texto="⋮" />
            <Toque texto={t('icono.android_agregar', 'Agregar a la pantalla principal')} fuerte />
            <Toque texto={t('icono.instalar_corto', 'Instalar')} />
          </Fila>
        </PasoGuia>
      )}
      <Texto tam={14} color={c.tinta2}>
        {t('icono.android_cinta', 'La app instalada abre sin barra del navegador y sigue manejando la cinta.')}
      </Texto>
    </Panel>
  )
}

export const PantallaIcono: React.FC<Volver & { de?: Sistema }> = ({ volver, de = sistema() }) => {
  const t = useT()
  const origen = globalThis.location?.origin ?? ''
  return (
    <Pagina titulo={t('icono.titulo', 'Ícono en tu pantalla')} alVolver={volver}>
      {de === 'iphone' && <GuiaIphone origen={origen} />}
      {de === 'android' && <GuiaAndroid />}
      {de === 'otro' && (
        <>
          <Acordeon titulo="iPhone">
            <GuiaIphone origen={origen} />
          </Acordeon>
          <Acordeon titulo="Android">
            <GuiaAndroid />
          </Acordeon>
        </>
      )}
    </Pagina>
  )
}
