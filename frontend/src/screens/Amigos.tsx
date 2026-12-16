import React, { useState } from 'react'

import { View } from 'react-native'

import { Boton } from '@componentes/Boton'
import { Mascota } from '@componentes/Mascota'
import { Aviso, Barra, Campo, Pagina, Panel } from '@componentes/Panel'
import { Texto } from '@componentes/Texto'
import { useCuenta } from '@contextos/Cuenta'
import { useT } from '@contextos/Idioma'
import { useDatos } from '@hooks/useDatos'
import type { FilaTabla } from '@servicios/casa'
import { useColores } from '@tema'

import type { Comun } from './comun'

const SinCasa: React.FC<{ alEntrar: () => void }> = ({ alEntrar }) => {
  const { api } = useCuenta()
  const t = useT()
  const [nombre, setNombre] = useState('')
  const [codigo, setCodigo] = useState('')
  const [error, setError] = useState<string | null>(null)
  const hacer = (f: Promise<unknown> | undefined) => {
    setError(null)
    f?.then(alEntrar, (e: unknown) => setError(e instanceof Error ? e.message : 'Algo falló'))
  }
  return (
    <>
      <Texto>{t('amigos.vacio', 'Entrenar en compañía es opcional. Aquí verás a tu gente.')}</Texto>
      <Aviso texto={error} />
      <Panel titulo={t('amigos.tengo', 'Tengo un código')}>
        <Campo
          rotulo={t('amigos.codigo', 'Código')}
          value={codigo}
          onChangeText={setCodigo}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={12}
        />
        <Boton
          texto={t('amigos.entrar', 'Entrar al grupo')}
          clase="principal"
          inactivo={!codigo.trim()}
          alTocar={() => hacer(api?.unirse(codigo))}
        />
      </Panel>
      <Panel titulo={t('amigos.crear', 'Crear un grupo')}>
        <Campo rotulo={t('amigos.nombre', 'Nombre del grupo')} value={nombre} onChangeText={setNombre} maxLength={60} />
        <Boton
          texto={t('amigos.crear_boton', 'Crear')}
          inactivo={!nombre.trim()}
          alTocar={() => hacer(api?.crearCasa(nombre))}
        />
      </Panel>
    </>
  )
}

const FilaDeTabla: React.FC<{ f: FilaTabla }> = ({ f }) => {
  const c = useColores()
  const t = useT()
  const estado = {
    ACTIVA: t('amigos.dias', '{d} de {m} días', { d: f.dias, m: f.meta }),
    PRIMERA_SEMANA: t('amigos.primera', 'Primera semana'),
    EN_PAUSA: t('amigos.pausa', 'En pausa'),
  }[f.estado]
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 }}>
      <Texto tam={24} peso="cifra" color={c.tinta2} style={{ width: 28 }}>
        {f.lugar ?? '–'}
      </Texto>
      <View style={{ flex: 1 }}>
        <Texto peso={f.yo ? 'fuerte' : 'texto'} numberOfLines={1}>
          {f.nombre}
        </Texto>
        {f.racha !== undefined && (
          <Texto tam={14} color={f.racha > 0 ? c.accion : c.tinta2}>
            {`🔥 ${t('amigos.racha', 'Racha: {n} sem.', { n: f.racha })}`}
          </Texto>
        )}
      </View>
      <Texto color={c.tinta2}>{estado}</Texto>
      <Texto tam={24} peso="cifra" style={{ width: 48, textAlign: 'right' }}>
        {f.puntos ?? ''}
      </Texto>
    </View>
  )
}

export const Amigos: React.FC<Comun> = ({ ir }) => {
  const { activa, perfil, api, sincronizar } = useCuenta()
  const c = useColores()
  const t = useT()
  const { dato, error, recargar } = useDatos('casa', (a) => a.semanaCasa())
  const [explica, setExplica] = useState(false)
  const [codigo, setCodigo] = useState<string | null>(null)
  const [invita, setInvita] = useState(false)
  const [falla, setFalla] = useState<string | null>(null)
  const refrescar = async () => {
    setCodigo(null)
    setInvita(false)
    await sincronizar()
    await recargar()
  }
  const hacer = (f: Promise<unknown> | undefined) => {
    setFalla(null)
    f?.catch((e: unknown) => setFalla(e instanceof Error ? e.message : 'Algo falló'))
  }
  if (!activa || !perfil) {
    return (
      <Pagina titulo={t('menu.amigos', 'Amigos')}>
        <Texto>{t('amigos.falta', 'Para ver a tu gente, entra a tu cuenta y completa tus datos.')}</Texto>
        <Boton
          texto={activa ? t('datos.nuevo', 'Cuéntanos de ti') : t('entrar.entrar', 'Entrar')}
          clase="principal"
          alTocar={() => ir(activa ? 'perfil/datos' : 'entrar')}
        />
      </Pagina>
    )
  }
  if (!dato) {
    return (
      <Pagina titulo={t('menu.amigos', 'Amigos')}>
        <Aviso texto={error} />
        {dato === null && <SinCasa alEntrar={() => void refrescar()} />}
      </Pagina>
    )
  }
  const { reto } = dato
  const texto = reto && t('hoy.juntos', 'Juntos: {a} de {m} días', { a: reto.avance, m: reto.meta })
  return (
    <Pagina titulo={dato.nombre}>
      <Aviso texto={falla ?? error} />
      {dato.rachaCasa !== undefined && dato.rachaCasa !== null && (
        <Panel destacado>
          <Mascota
            pose={dato.rachaCasa > 0 ? 'celebra' : 'hola'}
            tam={84}
            dice={
              dato.rachaCasa > 0
                ? t('amigos.racha_juntos', '¡Racha en equipo: {n} semanas seguidas cumpliendo todos!', {
                    n: dato.rachaCasa,
                  })
                : t('amigos.racha_empieza', 'Cumplan todos esta semana y arranca su racha en equipo.')
            }
          />
        </Panel>
      )}
      <Panel titulo={t('amigos.semana', 'Esta semana')}>
        <Texto tam={15} color={c.tinta2}>
          {t('amigos.cierra', 'Cierra el domingo a las 23:59')}
        </Texto>
        {reto && texto && (
          <>
            <Texto tam={20} peso="fuerte">
              {reto.logrado ? `${texto}. ${t('hoy.logrado', 'Logrado.')}` : texto}
            </Texto>
            <Barra parte={reto.avance / reto.meta} descripcion={texto} />
          </>
        )}
        <View>
          {dato.tabla.map((f, n) => (
            <FilaDeTabla key={`${f.nombre}-${n}`} f={f} />
          ))}
        </View>
        {dato.tabla.length < 2 && (
          <Texto color={c.tinta2}>{t('amigos.sola', 'Con otra persona más empiezan la tabla y el reto juntos.')}</Texto>
        )}
        <Boton
          texto={t('amigos.como', '¿Cómo se cuentan los puntos?')}
          clase="plano"
          alTocar={() => setExplica(!explica)}
        />
        {explica && (
          <Texto>
            {t(
              'amigos.puntos',
              'Cada quien compite contra su propia meta. Cumplir tus días da 70 puntos y tus minutos, 30. Pasarte no suma más, así nadie tiene que excederse. Lo apuntado a mano cuenta para tu racha, pero no aquí. Los demás solo ven tu nombre, tus días y tus puntos.',
            )}
          </Texto>
        )}
      </Panel>
      <Boton texto={t('amigos.invitar', 'Invitar')} alTocar={() => setInvita(!invita)} />
      {invita && (
        <Panel titulo={t('amigos.comparte', 'Comparte este código')}>
          <Texto tam={44} peso="cifra" selectable>
            {codigo ?? dato.codigo}
          </Texto>
          <Boton
            texto={t('amigos.cambiar', 'Cambiar el código')}
            clase="plano"
            alTocar={() => hacer(api?.codigoNuevo().then((x) => setCodigo(x.codigo)))}
          />
          <Boton
            texto={t('amigos.salir', 'Salir del grupo')}
            clase="plano"
            alTocar={() => hacer(api?.salirDeCasa().then(refrescar))}
          />
        </Panel>
      )}
    </Pagina>
  )
}
