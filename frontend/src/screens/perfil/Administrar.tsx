import React, { useState } from 'react'

import { Boton } from '@componentes/Boton'
import { Aviso, Campo, Fila, Opciones, Pagina, Panel } from '@componentes/Panel'
import { Texto } from '@componentes/Texto'
import { useCuenta } from '@contextos/Cuenta'
import { useT } from '@contextos/Idioma'
import { useAccion } from '@hooks/useAccion'
import { useDatos } from '@hooks/useDatos'

import type { Volver } from './CintaYPulso'

const DOMINIO = '@myworkoutas.local'
const VACIA = { name: '', alias: '', password: '' }

export const Administrar: React.FC<Volver> = ({ volver }) => {
  const { api, activa } = useCuenta()
  const t = useT()
  const { dato, recargar, error } = useDatos('cuentas', (a) => a.cuentas())
  const [nueva, setNueva] = useState(VACIA)
  const [texto, setTexto] = useState({ clave: '', idioma: 'en', texto: '' })
  const [guardado, setGuardado] = useState(false)
  const { hacer: intentar, ocupado, falla } = useAccion()
  const hacer = (f: () => Promise<unknown> | undefined, despues: () => void) => {
    setGuardado(false)
    void intentar(f, async () => {
      despues()
      setGuardado(true)
      await recargar()
    })
  }
  return (
    <Pagina titulo={t('perfil.administrar', 'Administrar')} alVolver={volver}>
      <Aviso tipo="error" texto={falla ?? error} />
      <Aviso tipo="exito" texto={guardado ? t('comun.guardado', 'Guardado') : null} />
      <Panel titulo={t('admin.cuentas', 'Cuentas')}>
        {dato?.list.map((x) => (
          <Fila
            key={x.id}
            texto={`${x.name} (${x.alias ?? x.email})`}
            detalle={x.active ? t('admin.desactivar', 'Desactivar') : t('admin.activar', 'Activar')}
            alTocar={
              x.id === activa?.userId
                ? undefined
                : () =>
                    hacer(
                      () => api?.activarCuenta(x.id, !x.active),
                      () => undefined,
                    )
            }
          />
        ))}
      </Panel>
      <Panel titulo={t('admin.nueva', 'Nueva cuenta')}>
        <Campo
          rotulo={t('datos.nombre', 'Nombre')}
          value={nueva.name}
          onChangeText={(name) => setNueva({ ...nueva, name })}
        />
        <Campo
          rotulo={t('entrar.usuario', 'Usuario')}
          value={nueva.alias}
          onChangeText={(alias) => setNueva({ ...nueva, alias: alias.toLowerCase().trim() })}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <Campo
          rotulo={t('admin.clave', 'Clave (10 o más, con letras y números)')}
          value={nueva.password}
          onChangeText={(password) => setNueva({ ...nueva, password })}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <Boton
          texto={t('admin.crear', 'Crear cuenta')}
          clase="principal"
          inactivo={ocupado || !nueva.name.trim() || nueva.alias.length < 3 || nueva.password.length < 10}
          alTocar={() =>
            hacer(
              () => api?.crearCuenta({ ...nueva, email: `${nueva.alias}${DOMINIO}` }),
              () => setNueva(VACIA),
            )
          }
        />
      </Panel>
      <Panel titulo={t('admin.textos', 'Textos de la web')}>
        <Texto>{t('admin.textos_nota', 'Cambia un texto sin volver a publicar. La clave es como menu.hoy.')}</Texto>
        <Opciones
          valor={texto.idioma}
          opciones={[
            ['es', 'Español'],
            ['en', 'English'],
          ]}
          alElegir={(idioma) => setTexto({ ...texto, idioma })}
        />
        <Campo
          rotulo={t('admin.clave_texto', 'Clave del texto')}
          value={texto.clave}
          onChangeText={(clave) => setTexto({ ...texto, clave })}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <Campo
          rotulo={t('admin.texto', 'Texto')}
          value={texto.texto}
          onChangeText={(x) => setTexto({ ...texto, texto: x })}
        />
        <Boton
          texto={t('admin.guardar_texto', 'Guardar texto')}
          inactivo={ocupado || !texto.clave.trim() || !texto.texto.trim()}
          alTocar={() =>
            hacer(
              () => api?.guardarTexto(texto.clave.trim(), texto.idioma, texto.texto),
              () => setTexto({ ...texto, clave: '', texto: '' }),
            )
          }
        />
      </Panel>
    </Pagina>
  )
}
