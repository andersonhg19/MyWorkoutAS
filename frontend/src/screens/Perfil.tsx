import React from 'react'

import { View } from 'react-native'

import { Boton } from '@componentes/Boton'
import { Dato } from '@componentes/Dato'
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
import { PantallaColores, useNombreDeTema } from './perfil/Colores'
import { Historial } from './perfil/Historial'
import { PantallaIcono } from './perfil/Icono'
import { PantallaLogros, TarjetaLogros } from './perfil/Logros'
import { PantallaMetas } from './perfil/Metas'
import { MiCuenta } from './perfil/MiCuenta'
import { Pausar } from './perfil/Pausar'
import { Recordar } from './perfil/Recordar'
import { Reloj } from './perfil/Reloj'

export const Perfil: React.FC<Comun & { sub?: string; id?: string }> = (p) => {
  const { sub, id, ir, ajustes, alAjustar } = p
  const { activa, perfil, salir, elegir } = useCuenta()
  const t = useT()
  const { dato: semana } = useDatos('semana', (api) => (perfil ? api.miSemana() : Promise.resolve(undefined)))
  const nombreDeTema = useNombreDeTema()
  const volver = { texto: t('menu.perfil', 'Perfil'), ir: () => ir('perfil') }

  if (sub === 'cinta') return <CintaYPulso {...p} volver={volver} />
  if (sub === 'colores') return <PantallaColores {...p} volver={volver} />
  if (sub === 'icono') return <PantallaIcono volver={volver} />
  if (activa) {
    if (sub === 'datos') return <Datos alTerminar={() => ir(perfil ? 'perfil' : 'hoy')} />
    if (sub === 'historial') return <Historial id={id} ir={ir} volver={volver} />
    if (sub === 'logros') return <PantallaLogros volver={volver} />
    if (sub === 'metas') return <PantallaMetas volver={volver} />
    if (sub === 'pausa') return <Pausar volver={volver} />
    if (sub === 'recordatorio') return <Recordar volver={volver} />
    if (sub === 'cuenta') return <MiCuenta volver={volver} />
    if (sub === 'reloj') return <Reloj volver={volver} />
    if (sub === 'administrar' && activa.roles.includes('ADMIN')) return <Administrar volver={volver} />
  }
  /* Dos idiomas: un toque cambia al otro, sin ocupar una fila de botones. */
  const idioma = (
    <Fila
      icono="idioma"
      texto={t('perfil.idioma', 'Idioma')}
      detalle={ajustes.idioma === 'en' ? 'English' : 'Español'}
      alTocar={() => alAjustar({ idioma: ajustes.idioma === 'en' ? 'es' : 'en' })}
    />
  )
  const colores = (
    <Fila
      icono="color"
      texto={t('colores.titulo', 'Mis colores')}
      detalle={nombreDeTema(perfil ? perfil.entreno.tema : ajustes.tema)}
      alTocar={() => ir('perfil/colores')}
    />
  )
  const icono = (
    <Fila icono="telefono" texto={t('perfil.icono', 'Ícono en tu pantalla')} alTocar={() => ir('perfil/icono')} />
  )
  if (!activa) {
    return (
      <Pagina titulo={t('menu.perfil', 'Perfil')}>
        <Panel>
          <Texto>{t('perfil.sin', 'Entrenas sin cuenta: tus recorridos se quedan en este dispositivo.')}</Texto>
          <Boton texto={t('entrar.entrar', 'Entrar')} clase="principal" alTocar={() => ir('entrar')} />
          <Fila icono="cinta" texto={t('perfil.cinta', 'Cinta y límites')} alTocar={() => ir('perfil/cinta')} />
          {colores}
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
            <Dato
              rotulo={t('perfil.mejor', 'Mejor racha')}
              valor={t('perfil.dias', '{n} días', { n: semana.rachaDias?.mejor ?? 0 })}
            />
          </View>
        </Panel>
      )}
      {perfil && <TarjetaLogros alTocar={() => ir('perfil/logros')} />}
      <Panel titulo={t('perfil.mio', 'Mi progreso')}>
        <Fila icono="perfil" texto={t('perfil.datos', 'Mis datos')} alTocar={() => ir('perfil/datos')} />
        {perfil && (
          <>
            <Fila
              icono="meta"
              texto={t('perfil.metas', 'Mis metas')}
              detalle={t('perfil.dias', '{n} días', { n: perfil.diasSemana })}
              alTocar={() => ir('perfil/metas')}
            />
            <Fila icono="historial" texto={t('perfil.historial', 'Historial')} alTocar={() => ir('perfil/historial')} />
            <Fila
              icono="pausa"
              texto={t('perfil.pausa', 'Pausar mi racha')}
              detalle={
                semana?.pausa ? t('perfil.pausa_hasta', 'Hasta el {d}', { d: aDia(semana.pausa.hasta) }) : undefined
              }
              alTocar={() => ir('perfil/pausa')}
            />
          </>
        )}
      </Panel>
      {perfil && (
        <Panel titulo={t('perfil.avisos', 'Avisos y reloj')}>
          <Fila icono="reloj" texto={t('perfil.reloj', 'Mi reloj y mis avisos')} alTocar={() => ir('perfil/reloj')} />
          <Fila
            icono="campana"
            texto={t('perfil.recordatorio', 'Recordatorio')}
            alTocar={() => ir('perfil/recordatorio')}
          />
        </Panel>
      )}
      <Panel titulo={t('perfil.app', 'La app y mi cuenta')}>
        <Fila
          icono="cinta"
          texto={t('perfil.cinta', 'Cinta y límites')}
          detalle={`${ajustes.velMax} km/h, ${ajustes.inclMax} %`}
          alTocar={() => ir('perfil/cinta')}
        />
        {colores}
        {icono}
        {idioma}
        <Fila
          icono="candado"
          texto={t('perfil.cuenta', 'Mis datos guardados y mi cuenta')}
          alTocar={() => ir('perfil/cuenta')}
        />
        {activa.roles.includes('ADMIN') && (
          <Fila
            icono="ajustes"
            texto={t('perfil.administrar', 'Administrar')}
            alTocar={() => ir('perfil/administrar')}
          />
        )}
      </Panel>
      <Boton icono="personas" texto={t('perfil.cambiar', 'Cambiar de persona')} alTocar={() => elegir(null)} />
      <Boton texto={t('perfil.salir', 'Cerrar sesión')} clase="plano" alTocar={() => void salir()} />
    </Pagina>
  )
}
