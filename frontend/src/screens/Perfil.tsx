import React from 'react'

import { View } from 'react-native'

import { Boton } from '@componentes/Boton'
import { Fila, Pagina, Panel } from '@componentes/Panel'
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
import { PantallaIcono } from './perfil/Icono'
import { PantallaLogros, TarjetaLogros } from './perfil/Logros'
import { PantallaMetas } from './perfil/Metas'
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
  if (sub === 'icono') return <PantallaIcono volver={volver} />
  if (activa) {
    if (sub === 'datos') return <Datos alTerminar={() => ir(perfil ? 'perfil' : 'hoy')} />
    if (sub === 'historial') return <Historial id={id} ir={ir} volver={volver} />
    if (sub === 'logros') return <PantallaLogros volver={volver} />
    if (sub === 'metas') return <PantallaMetas volver={volver} />
    if (sub === 'pausa') return <Pausar volver={volver} />
    if (sub === 'recordatorio') return <Recordar volver={volver} />
    if (sub === 'reloj') return <Reloj volver={volver} />
    if (sub === 'administrar' && activa.roles.includes('ADMIN')) return <Administrar volver={volver} />
  }
  /* Dos idiomas: un toque cambia al otro, sin ocupar una fila de botones. */
  const idioma = (
    <Fila
      texto={t('perfil.idioma', 'Idioma')}
      detalle={ajustes.idioma === 'en' ? 'English' : 'Español'}
      alTocar={() => alAjustar({ idioma: ajustes.idioma === 'en' ? 'es' : 'en' })}
    />
  )
  const icono = <Fila texto={t('perfil.icono', 'Ícono en tu pantalla')} alTocar={() => ir('perfil/icono')} />
  if (!activa) {
    return (
      <Pagina titulo={t('menu.perfil', 'Perfil')}>
        <Panel>
          <Texto>{t('perfil.sin', 'Entrenas sin cuenta: tus recorridos se quedan en este dispositivo.')}</Texto>
          <Boton texto={t('entrar.entrar', 'Entrar')} clase="principal" alTocar={() => ir('entrar')} />
          <Fila texto={t('perfil.cinta', 'Cinta y límites')} alTocar={() => ir('perfil/cinta')} />
          {icono}
          {idioma}
        </Panel>
      </Pagina>
    )
  }
  return (
    <Pagina titulo={perfil?.nombre ?? activa.nombre}>
      {semana && (
        <Panel destacado>
          <View style={{ flexDirection: 'row', gap: 16 }}>
            <Dato rotulo={t('perfil.semanas', 'Semanas cumplidas')} valor={String(semana.racha.cumplidas)} />
            <Dato rotulo={t('perfil.mejor', 'Mejor racha')} valor={String(semana.racha.mejor)} />
          </View>
        </Panel>
      )}
      {perfil && <TarjetaLogros alTocar={() => ir('perfil/logros')} />}
      <Panel>
        <Fila texto={t('perfil.datos', 'Mis datos')} alTocar={() => ir('perfil/datos')} />
        {perfil && (
          <>
            <Fila
              texto={t('perfil.metas', 'Mis metas')}
              detalle={t('perfil.dias', '{n} días', { n: perfil.diasSemana })}
              alTocar={() => ir('perfil/metas')}
            />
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
        {icono}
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

const Dato: React.FC<{ rotulo: string; valor: string }> = ({ rotulo, valor }) => (
  <View style={{ flex: 1, gap: 2 }}>
    <Texto tam={14}>{rotulo}</Texto>
    <Texto tam={34} peso="cifra">
      {valor}
    </Texto>
  </View>
)
