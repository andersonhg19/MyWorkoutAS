import React from 'react'

import { Boton } from '@componentes/Boton'
import { Fila, Opciones, Pagina, Panel } from '@componentes/Panel'
import { Texto } from '@componentes/Texto'
import { useCuenta } from '@contextos/Cuenta'
import { useT } from '@contextos/Idioma'
import { useDatos } from '@hooks/useDatos'
import { aDia } from '@logica/formato'

import { Datos } from './Datos'
import type { Comun } from './comun'
import { Administrar } from './perfil/Administrar'
import { CintaYPulso } from './perfil/CintaYPulso'
import { Historial } from './perfil/Historial'
import { Pausar } from './perfil/Pausar'
import { Recordar } from './perfil/Recordar'
import { Reloj } from './perfil/Reloj'

export const Perfil: React.FC<Comun & { sub?: string; id?: string }> = (p) => {
  const { sub, id, ir, ajustes, alAjustar } = p
  const { activa, perfil, salir, elegir } = useCuenta()
  const t = useT()
  const { dato: semana } = useDatos('semana', (api) => (perfil ? api.miSemana() : Promise.resolve(undefined)))
  const volver = { texto: t('menu.perfil', 'Perfil'), ir: () => ir('perfil') }

  if (sub === 'cinta') return <CintaYPulso {...p} volver={volver} />
  if (activa) {
    if (sub === 'datos') return <Datos alTerminar={() => ir(perfil ? 'perfil' : 'hoy')} />
    if (sub === 'historial') return <Historial id={id} ir={ir} volver={volver} />
    if (sub === 'pausa') return <Pausar volver={volver} />
    if (sub === 'recordatorio') return <Recordar volver={volver} />
    if (sub === 'reloj') return <Reloj volver={volver} />
    if (sub === 'administrar' && activa.roles.includes('ADMIN')) return <Administrar volver={volver} />
  }
  const idioma = (
    <Opciones
      rotulo={t('perfil.idioma', 'Idioma')}
      valor={ajustes.idioma}
      opciones={[
        ['es', 'Español'],
        ['en', 'English'],
      ]}
      alElegir={(x) => alAjustar({ idioma: x })}
    />
  )
  if (!activa) {
    return (
      <Pagina titulo={t('menu.perfil', 'Perfil')}>
        <Panel>
          <Texto>{t('perfil.sin', 'Entrenas sin cuenta: tus recorridos se quedan en este dispositivo.')}</Texto>
          <Boton texto={t('entrar.entrar', 'Entrar')} clase="principal" alTocar={() => ir('entrar')} />
          <Fila texto={t('perfil.cinta', 'Cinta y límites')} alTocar={() => ir('perfil/cinta')} />
          {idioma}
        </Panel>
      </Pagina>
    )
  }
  return (
    <Pagina titulo={perfil?.nombre ?? activa.nombre}>
      {semana && (
        <Texto>
          {t('perfil.cumplidas', 'Semanas cumplidas: {n}. Mejor racha: {m}.', {
            n: semana.racha.cumplidas,
            m: semana.racha.mejor,
          })}
        </Texto>
      )}
      <Panel>
        <Fila
          texto={t('perfil.meta', 'Mis datos y mi meta')}
          detalle={perfil ? t('perfil.dias', '{n} días', { n: perfil.diasSemana }) : undefined}
          alTocar={() => ir('perfil/datos')}
        />
        {perfil && (
          <>
            <Fila texto={t('perfil.historial', 'Historial')} alTocar={() => ir('perfil/historial')} />
            <Fila
              texto={t('perfil.pausa', 'Pausar mi racha')}
              detalle={
                semana?.pausa
                  ? t('perfil.pausa_hasta', 'Hasta el {d}', { d: aDia(semana.pausa.hasta, ajustes.idioma) })
                  : undefined
              }
              alTocar={() => ir('perfil/pausa')}
            />
            <Fila texto={t('perfil.reloj', 'Mi reloj y mis avisos')} alTocar={() => ir('perfil/reloj')} />
            <Fila texto={t('perfil.recordatorio', 'Recordatorio')} alTocar={() => ir('perfil/recordatorio')} />
          </>
        )}
        <Fila
          texto={t('perfil.cinta', 'Cinta y límites')}
          detalle={`${ajustes.velMax} km/h, ${ajustes.inclMax} %`}
          alTocar={() => ir('perfil/cinta')}
        />
        {activa.roles.includes('ADMIN') && (
          <Fila texto={t('perfil.administrar', 'Administrar')} alTocar={() => ir('perfil/administrar')} />
        )}
        {idioma}
      </Panel>
      <Boton texto={t('perfil.cambiar', 'Cambiar de persona')} alTocar={() => elegir(null)} />
      <Boton texto={t('perfil.salir', 'Cerrar sesión')} clase="plano" alTocar={() => void salir()} />
    </Pagina>
  )
}
