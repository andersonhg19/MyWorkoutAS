import React, { useState } from 'react'

import { Pressable, View } from 'react-native'

import { Boton } from '@componentes/Boton'
import { Aviso, Campo, Pagina, Panel } from '@componentes/Panel'
import { Texto } from '@componentes/Texto'
import { useCuenta } from '@contextos/Cuenta'
import { useT } from '@contextos/Idioma'
import { RADIO, useColores } from '@tema'
import { mensajeDe } from '@utils/errores'

const CARA = 160

const Cara: React.FC<{ nombre: string; alTocar: () => void }> = ({ nombre, alTocar }) => {
  const c = useColores()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={nombre}
      onPress={alTocar}
      style={({ pressed }) => ({ width: CARA, gap: 8, opacity: pressed ? 0.7 : 1 })}
    >
      <View
        style={{
          height: CARA,
          borderRadius: RADIO.panel,
          backgroundColor: c.hundido,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Texto tam={72} peso="cifra" color={c.accion}>
          {nombre.slice(0, 1).toUpperCase()}
        </Texto>
      </View>
      <Texto tam={20} peso="fuerte" numberOfLines={1} style={{ textAlign: 'center' }}>
        {nombre}
      </Texto>
    </Pressable>
  )
}

interface Props {
  /** Solo pide la clave: la sesión de esta persona venció. */
  usuario?: string
  alSinCuenta: () => void
}

export const Entrar: React.FC<Props> = ({ usuario = '', alSinCuenta }) => {
  const { cuentas, entrar, elegir } = useCuenta()
  const t = useT()
  const [otra, setOtra] = useState(!!usuario)
  const [quien, setQuien] = useState(usuario)
  const [clave, setClave] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [entrando, setEntrando] = useState(false)

  const enviar = () => {
    setError(null)
    setEntrando(true)
    entrar(quien, clave)
      .catch((e: unknown) => setError(mensajeDe(e)))
      .finally(() => setEntrando(false))
  }

  if (cuentas.length > 0 && !otra) {
    return (
      <Pagina titulo={t('entrar.quien', '¿Quién entrena?')} ancho={900}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 20 }}>
          {cuentas.map((x) => (
            <Cara key={x.userId} nombre={x.nombre} alTocar={() => elegir(x.userId)} />
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Boton texto={t('entrar.otra', 'Otra persona')} alTocar={() => setOtra(true)} />
          <Boton texto={t('entrar.sin', 'Entrenar sin cuenta')} clase="plano" alTocar={alSinCuenta} />
        </View>
      </Pagina>
    )
  }
  return (
    <Pagina titulo="MyWorkoutAS" ancho={480}>
      <Panel titulo={t('entrar.titulo', 'Entra a tu cuenta')}>
        <Campo
          rotulo={t('entrar.usuario', 'Usuario')}
          value={quien}
          onChangeText={setQuien}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="username"
        />
        <Campo
          rotulo={t('entrar.clave', 'Clave')}
          value={clave}
          onChangeText={setClave}
          secureTextEntry
          autoComplete="current-password"
          onSubmitEditing={enviar}
        />
        <Aviso texto={error} />
        <Boton
          texto={entrando ? t('entrar.entrando', 'Entrando…') : t('entrar.entrar', 'Entrar')}
          clase="principal"
          alto={60}
          inactivo={entrando || !quien.trim() || !clave}
          alTocar={enviar}
        />
      </Panel>
      {cuentas.length > 0 && !usuario && (
        <Boton texto={t('comun.volver', 'Volver')} clase="plano" alTocar={() => setOtra(false)} />
      )}
      <Boton texto={t('entrar.sin', 'Entrenar sin cuenta')} clase="plano" alTocar={alSinCuenta} />
    </Pagina>
  )
}
