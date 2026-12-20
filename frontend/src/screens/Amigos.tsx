import React, { useState } from 'react'

import { View } from 'react-native'

import { Acordeon } from '@componentes/Acordeon'
import { Anillo } from '@componentes/Anillo'
import { Arte } from '@componentes/Arte'
import { Boton } from '@componentes/Boton'
import { Cargando } from '@componentes/Cargando'
import { Confirmar } from '@componentes/Confirmar'
import { Degradado } from '@componentes/Degradado'
import { Llama } from '@componentes/Llama'
import { Mascota } from '@componentes/Mascota'
import { Aviso, Barra, Campo, Pagina, Panel } from '@componentes/Panel'
import { Texto } from '@componentes/Texto'
import { Vacio } from '@componentes/Vacio'
import { useCuenta } from '@contextos/Cuenta'
import { useT } from '@contextos/Idioma'
import { useAccion } from '@hooks/useAccion'
import { useDatos } from '@hooks/useDatos'
import type { FilaTabla } from '@servicios/casa'
import { PALETAS, RADIO, useColores } from '@tema'
import { compartir } from '@utils/dispositivo'

import type { Comun } from './comun'

const SinCasa: React.FC<{ alEntrar: () => void }> = ({ alEntrar }) => {
  const { api } = useCuenta()
  const t = useT()
  const [nombre, setNombre] = useState('')
  const [codigo, setCodigo] = useState('')
  const { hacer, ocupado, falla } = useAccion()
  return (
    <>
      <Panel>
        <Vacio
          titulo={t('amigos.vacio_titulo', 'Juntos se sostiene mejor')}
          texto={t('amigos.vacio', 'Entrenar en compañía es opcional. Aquí verás a tu gente.')}
        />
      </Panel>
      <Aviso tipo="error" texto={falla} />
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
          inactivo={!codigo.trim() || ocupado}
          alTocar={() => void hacer(() => api?.unirse(codigo), alEntrar)}
        />
      </Panel>
      <Acordeon titulo={t('amigos.crear', 'Crear un grupo')} resumen={t('amigos.crear_nota', 'Y compartes el código')}>
        <Campo rotulo={t('amigos.nombre', 'Nombre del grupo')} value={nombre} onChangeText={setNombre} maxLength={60} />
        <Boton
          texto={t('amigos.crear_boton', 'Crear')}
          inactivo={!nombre.trim() || ocupado}
          alTocar={() => void hacer(() => api?.crearCasa(nombre), alEntrar)}
        />
      </Acordeon>
    </>
  )
}

/** Una persona del grupo: medalla con su inicial, racha con llama, anillo de días y puntos. */
const FilaDeTabla: React.FC<{ f: FilaTabla }> = ({ f }) => {
  const c = useColores()
  const t = useT()
  const estado = {
    ACTIVA: t('amigos.dias', '{d} de {m} días', { d: f.dias, m: f.meta }),
    PRIMERA_SEMANA: t('amigos.primera', 'Primera semana'),
    EN_PAUSA: t('amigos.pausa', 'En pausa'),
  }[f.estado]
  const medalla = f.lugar ? PALETAS.medallas[f.lugar] : undefined
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 12,
        borderRadius: RADIO.control,
        backgroundColor: f.yo ? c.resalte : c.hundido,
        borderWidth: 1,
        borderColor: f.yo ? c.resalteBorde : 'transparent',
      }}
    >
      <View
        style={{
          width: 48,
          height: 48,
          borderRadius: 24,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Degradado colores={medalla ?? c.degradado} radio={24} />
        <Texto tam={22} peso="cifra" color={medalla ? PALETAS.sobreMedalla : c.sobreAccion}>
          {f.nombre.slice(0, 1).toUpperCase()}
        </Texto>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Texto peso="fuerte" numberOfLines={1}>
          {f.lugar ? `${f.lugar}. ${f.nombre}` : f.nombre}
        </Texto>
        {f.racha !== undefined && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Llama viva={f.racha > 0} tam={14} />
            <Texto tam={14} color={f.racha > 0 ? c.accion : c.tinta2}>
              {t('amigos.racha_dias', 'Racha: {n} días', { n: f.racha })}
            </Texto>
          </View>
        )}
        <Texto tam={14} color={c.tinta2}>
          {estado}
        </Texto>
      </View>
      {f.estado === 'ACTIVA' && (
        <Anillo parte={f.dias / Math.max(1, f.meta)} tam={52} grosor={7} descripcion={estado}>
          <Texto tam={15} peso="cifra">{`${f.dias}/${f.meta}`}</Texto>
        </Anillo>
      )}
      <View style={{ alignItems: 'flex-end', minWidth: 44 }}>
        <Texto tam="titulo" peso="cifra">
          {f.puntos ?? '–'}
        </Texto>
        {f.puntos !== null && (
          <Texto tam="mini" color={c.tinta2}>
            {t('amigos.pts', 'pts')}
          </Texto>
        )}
      </View>
    </View>
  )
}

export const Amigos: React.FC<Comun> = ({ ir }) => {
  const { activa, perfil, api, sincronizar } = useCuenta()
  const c = useColores()
  const t = useT()
  const { dato, error, recargar, cargando } = useDatos('casa', (a) => a.semanaCasa())
  const [codigo, setCodigo] = useState<string | null>(null)
  const [invita, setInvita] = useState(false)
  const [enviado, setEnviado] = useState<string | null>(null)
  const { hacer, ocupado, falla } = useAccion()
  const refrescar = async () => {
    setCodigo(null)
    setInvita(false)
    await sincronizar()
    await recargar()
  }
  if (!activa || !perfil) {
    return (
      <Pagina titulo={t('menu.amigos', 'Amigos')}>
        <Panel>
          <Vacio
            titulo={t('amigos.vacio_titulo', 'Juntos se sostiene mejor')}
            texto={t('amigos.falta', 'Para ver a tu gente, entra a tu cuenta y completa tus datos.')}
            accion={{
              texto: activa ? t('datos.nuevo', 'Cuéntanos de ti') : t('entrar.entrar', 'Entrar'),
              alTocar: () => ir(activa ? 'perfil/datos' : 'entrar'),
            }}
          />
        </Panel>
      </Pagina>
    )
  }
  if (!dato) {
    return (
      <Pagina titulo={t('menu.amigos', 'Amigos')}>
        {cargando && <Cargando />}
        <Aviso
          tipo="error"
          texto={error}
          accion={{ texto: t('comun.reintentar', 'Reintentar'), alTocar: () => void recargar() }}
        />
        {dato === null && <SinCasa alEntrar={() => void refrescar()} />}
      </Pagina>
    )
  }
  const { reto } = dato
  const texto = reto && t('hoy.juntos', 'Juntos: {a} de {m} días', { a: reto.avance, m: reto.meta })
  return (
    <Pagina titulo={dato.nombre}>
      <Aviso tipo="error" texto={falla ?? error} />
      {dato.rachaCasa !== undefined && dato.rachaCasa !== null && (
        <View style={{ borderRadius: RADIO.panel, overflow: 'hidden', padding: 18, gap: 10 }}>
          <Arte tipo="juntos" velo={0.45} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Llama viva={dato.rachaCasa > 0} tam={54} />
            <View style={{ flex: 1 }}>
              <Texto tam="cifraM" peso="cifra" color={c.sobreFoto}>
                {String(dato.rachaCasa)}
              </Texto>
              <Texto tam={15} peso="fuerte" color={c.sobreFoto}>
                {t('amigos.racha_equipo', 'semanas de racha en equipo')}
              </Texto>
            </View>
            <Mascota pose={dato.rachaCasa > 0 ? 'celebra' : 'hola'} tam={84} />
          </View>
          <Texto tam={15} color={c.sobreFoto}>
            {dato.rachaCasa > 0
              ? t('amigos.racha_juntos', '¡Racha en equipo: {n} semanas seguidas cumpliendo todos!', {
                  n: dato.rachaCasa,
                })
              : t('amigos.racha_empieza', 'Cumplan todos esta semana y arranca su racha en equipo.')}
          </Texto>
        </View>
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
        <View style={{ gap: 8 }}>
          {dato.tabla.map((f, n) => (
            <FilaDeTabla key={`${f.nombre}-${n}`} f={f} />
          ))}
        </View>
        {dato.tabla.length < 2 && (
          <Texto color={c.tinta2}>{t('amigos.sola', 'Con otra persona más empiezan la tabla y el reto juntos.')}</Texto>
        )}
        <Acordeon plano titulo={t('amigos.como', '¿Cómo se cuentan los puntos?')}>
          <Texto>
            {t(
              'amigos.puntos',
              'Cada quien compite contra su propia meta. Cumplir tus días da 70 puntos y tus minutos, 30. Pasarte no suma más, así nadie tiene que excederse. Lo apuntado a mano cuenta para tu racha, pero no aquí. Los demás solo ven tu nombre, tus días y tus puntos.',
            )}
          </Texto>
        </Acordeon>
      </Panel>
      <Boton icono="compartir" texto={t('amigos.invitar', 'Invitar')} alTocar={() => setInvita(!invita)} />
      {invita && (
        <Panel titulo={t('amigos.comparte', 'Comparte este código')}>
          <Texto tam="cifraM" peso="cifra" selectable>
            {codigo ?? dato.codigo}
          </Texto>
          <Boton
            texto={t('amigos.enviar', 'Enviar invitación')}
            clase="principal"
            alTocar={() =>
              void compartir(
                t('amigos.mensaje', 'Entrena conmigo en MyWorkoutAS. En Amigos, entra con este código: {c}', {
                  c: codigo ?? dato.codigo,
                }),
              ).then((x) =>
                setEnviado(x === 'copiado' ? t('amigos.copiado', 'Invitación copiada: pégala en el chat.') : null),
              )
            }
          />
          <Aviso tipo="exito" texto={enviado} />
          <Boton
            texto={t('amigos.cambiar', 'Cambiar el código')}
            clase="plano"
            inactivo={ocupado}
            alTocar={() => void hacer(() => api?.codigoNuevo().then((x) => setCodigo(x.codigo)))}
          />
        </Panel>
      )}
      <Confirmar
        texto={t('amigos.salir', 'Salir del grupo')}
        pregunta={t('amigos.seguro', 'Dejarás de ver la tabla y la racha en equipo. Puedes volver con un código.')}
        confirmar={t('amigos.si_salir', 'Sí, salir del grupo')}
        inactivo={ocupado}
        alConfirmar={() => void hacer(() => api?.salirDeCasa(), refrescar)}
      />
    </Pagina>
  )
}
