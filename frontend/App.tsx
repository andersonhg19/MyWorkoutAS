import React, { useEffect, useMemo, useRef, useState } from 'react'

import { Pressable, View } from 'react-native'

import { useFonts } from 'expo-font'
import { StatusBar } from 'expo-status-bar'

import { Icono, NombreIcono } from '@componentes/Icono'
import { Texto } from '@componentes/Texto'
import { ProveedorCuenta, useCuenta } from '@contextos/Cuenta'
import { ProveedorDeshacer } from '@contextos/Deshacer'
import { ProveedorIdioma, useT } from '@contextos/Idioma'
import { MascotaCallada } from '@contextos/Mascota'
import { useActualizar } from '@hooks/useActualizar'
import { useAncha } from '@hooks/useAncha'
import { useEntreno } from '@hooks/useEntreno'
import { useRuta } from '@hooks/useRuta'
import { AJUSTES_INICIALES, Ajustes, cambiarSesion, guardarAjustes, leerAjustes } from '@logica/almacen'
import { aFecha } from '@logica/formato'
import { MiPlan, alVolver, registrar } from '@logica/miPlan'
import { Amigos } from '@pantallas/Amigos'
import { Consola } from '@pantallas/Consola'
import { Cuerpo } from '@pantallas/Cuerpo'
import { Entrar } from '@pantallas/Entrar'
import { Hoy } from '@pantallas/Hoy'
import { Perfil } from '@pantallas/Perfil'
import { Planes } from '@pantallas/Planes'
import { Resumen } from '@pantallas/Resumen'
import { PantallaRutina } from '@pantallas/Rutina'
import type { Comun } from '@pantallas/comun'
import type { Sensacion } from '@servicios/casa'
import { ProveedorColores, coloresDe, useColores } from '@tema'
import BarlowCondensed_700Bold from '@tema/fuentes/BarlowCondensed_700Bold.woff2'
import Barlow_500Medium from '@tema/fuentes/Barlow_500Medium.woff2'
import Barlow_700Bold from '@tema/fuentes/Barlow_700Bold.woff2'
import { ponerSonido } from '@utils/dispositivo'

import type { SesionDePlan } from './src/planes'

const Pestanas: React.FC<{ actual: string; ir: (r: string) => void; lateral: boolean }> = ({ actual, ir, lateral }) => {
  const c = useColores()
  const t = useT()
  const pestanas: [NombreIcono, string][] = [
    ['hoy', t('menu.hoy', 'Hoy')],
    ['planes', t('menu.planes', 'Planes')],
    ['cuerpo', t('menu.cuerpo', 'Cuerpo')],
    ['amigos', t('menu.amigos', 'Amigos')],
    ['perfil', t('menu.perfil', 'Perfil')],
  ]
  return (
    <View
      role="navigation"
      style={{
        backgroundColor: c.superficie,
        flexDirection: lateral ? 'column' : 'row',
        ...(lateral ? { width: 96, paddingTop: 16, gap: 8 } : { minHeight: 60 }),
      }}
    >
      {pestanas.map(([ruta, nombre]) => {
        const aqui = ruta === actual
        return (
          <Pressable
            key={ruta}
            accessibilityRole="tab"
            accessibilityLabel={nombre}
            accessibilityState={{ selected: aqui }}
            onPress={() => ir(ruta)}
            style={{
              flex: lateral ? undefined : 1,
              minHeight: 60,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 2,
              ...(lateral
                ? { borderLeftWidth: 4, borderLeftColor: aqui ? c.accion : 'transparent' }
                : { borderTopWidth: 4, borderTopColor: aqui ? c.accion : 'transparent' }),
            }}
          >
            <Icono nombre={ruta} color={aqui ? c.accion : c.tinta2} />
            <Texto tam="mini" peso={aqui ? 'fuerte' : 'texto'} color={aqui ? c.tinta : c.tinta2}>
              {nombre}
            </Texto>
          </Pressable>
        )
      })}
    </View>
  )
}

/** Apunta el entreno en el plan al terminar, y lo corrige si después la persona dice cómo le sentó. */
const usePlanTrasEntreno = (terminado: ReturnType<typeof useEntreno>['terminado']) => {
  const { perfil, guardarPlan, api } = useCuenta()
  const antes = useRef<{ id: string; plan: MiPlan; entreno: SesionDePlan } | null>(null)
  const dias = perfil?.diasSemana ?? 3
  const aplicar = (sensacion?: Sensacion) => {
    const a = antes.current
    if (!a || !terminado) return
    void guardarPlan(
      registrar(a.plan, a.entreno, { segundos: terminado.sesion.segundos, hoy: aFecha() }, sensacion, dias),
    )
  }
  const alTerminar = useRef(aplicar)
  alTerminar.current = aplicar
  const plan = perfil?.plan
  useEffect(() => {
    if (!terminado) {
      antes.current = null
      return
    }
    const entreno = terminado.entreno as Partial<SesionDePlan> | null
    const id = terminado.sesion.id
    if (antes.current?.id === id || !plan || !entreno?.plan || terminado.sesion.prueba) return
    const vigente = alVolver(plan, aFecha())
    if (vigente.id !== entreno.plan.id || vigente.semana !== entreno.plan.semana) return
    antes.current = { id, plan: vigente, entreno: entreno as SesionDePlan }
    alTerminar.current()
  }, [terminado, plan])

  return (s: Sensacion) => {
    if (!terminado) return
    const { id } = terminado.sesion
    void cambiarSesion(id, { sensacion: s })
    if (terminado.guardado === 'servidor') void api?.sensacion(id, s).catch(() => undefined)
    aplicar(s)
  }
}

const Casa: React.FC<{ ajustes: Ajustes; alAjustar: Comun['alAjustar'] }> = ({ ajustes: delEquipo, alAjustar }) => {
  const { listo, activa, perfil, vencida } = useCuenta()
  const c = useColores()
  const lateral = useAncha()
  const [[ruta, sub, id], ir] = useRuta('hoy')
  const [sinCuenta, setSinCuenta] = useState(false)
  /* Entrar, elegir o cambiar de persona deja atrás el "sin cuenta". */
  const quien = activa?.userId
  useEffect(() => setSinCuenta(false), [quien])
  const ajustes = useMemo<Ajustes>(
    () =>
      perfil
        ? {
            ...delEquipo,
            pesoKg: perfil.pesoKg,
            alturaCm: perfil.alturaCm,
            velMax: perfil.velMax,
            inclMax: perfil.inclMax,
          }
        : delEquipo,
    [delEquipo, perfil],
  )
  const entrenando = useEntreno(ajustes)
  const alSentir = usePlanTrasEntreno(entrenando.terminado)
  const { curso, terminado } = entrenando
  useActualizar(!!curso || !!terminado || ruta === 'rutina')

  if (curso) {
    return (
      <Consola
        sesion={curso.sesion}
        cinta={curso.cinta}
        nombre={curso.nombre}
        tramos={curso.tramos}
        topes={ajustes}
        aviso={entrenando.error}
        reconectando={entrenando.conectando}
        alTerminar={() => void entrenando.terminar()}
        alReconectar={() => void entrenando.reconectar()}
        alConectarPulso={() => void entrenando.conectarSensor()}
        meta={curso.meta}
      />
    )
  }
  if (terminado) {
    return (
      <Resumen
        key={terminado.sesion.id}
        terminado={terminado}
        sinCalorias={perfil?.entreno.cribado.alimentacion}
        mensaje={perfil?.plan?.mensaje}
        alSentir={terminado.sesion.usuario === undefined ? undefined : alSentir}
        alCerrar={entrenando.cerrarResumen}
      />
    )
  }
  if (!listo) return null
  const entrar = ruta === 'entrar'
  if ((vencida || !activa) && (!sinCuenta || entrar)) {
    return (
      <Entrar
        usuario={activa?.alias}
        alSinCuenta={() => {
          setSinCuenta(true)
          ir('hoy')
        }}
      />
    )
  }
  const comun: Comun = { entrenando, ajustes, alAjustar, ir }
  const pantalla =
    ruta === 'planes' ? (
      <Planes {...comun} id={sub} />
    ) : ruta === 'cuerpo' ? (
      <Cuerpo {...comun} sub={sub} />
    ) : ruta === 'rutina' ? (
      <PantallaRutina {...comun} id={sub} />
    ) : ruta === 'amigos' ? (
      <Amigos {...comun} />
    ) : ruta === 'perfil' ? (
      <Perfil {...comun} sub={sub} id={id} />
    ) : (
      <Hoy {...comun} />
    )
  const actual = ruta === 'rutina' ? 'planes' : ['planes', 'cuerpo', 'amigos', 'perfil'].includes(ruta) ? ruta : 'hoy'
  return (
    <View style={{ flex: 1, backgroundColor: c.fondo, flexDirection: lateral ? 'row' : 'column' }}>
      {lateral && <Pestanas actual={actual} ir={ir} lateral />}
      <View style={{ flex: 1 }} key={activa?.userId ?? 0}>
        {pantalla}
      </View>
      {!lateral && <Pestanas actual={actual} ir={ir} lateral={false} />}
    </View>
  )
}

/** El color que eligió la persona; sin cuenta, el último de este equipo. */
const ConColor: React.FC<React.PropsWithChildren<{ deEquipo?: string }>> = ({ deEquipo, children }) => {
  const { perfil } = useCuenta()
  return <ProveedorColores value={coloresDe(perfil ? perfil.entreno.tema : deEquipo)}>{children}</ProveedorColores>
}

export default function App() {
  const [fuentes, errorFuentes] = useFonts({ Barlow_500Medium, Barlow_700Bold, BarlowCondensed_700Bold })
  const c = useColores()
  const [ajustes, setAjustes] = useState<Ajustes>(AJUSTES_INICIALES)
  useEffect(() => void leerAjustes().then(setAjustes), [])
  useEffect(() => ponerSonido(ajustes.sonido === true), [ajustes.sonido])
  const ajustar = (x: Partial<Ajustes>) =>
    setAjustes((a) => {
      const nuevo = { ...a, ...x }
      void guardarAjustes(nuevo)
      return nuevo
    })
  return (
    <View style={{ flex: 1, backgroundColor: c.fondo }}>
      <StatusBar style="auto" />
      {(fuentes || errorFuentes) && (
        <ProveedorIdioma idioma={ajustes.idioma}>
          <ProveedorCuenta>
            <ConColor deEquipo={ajustes.tema}>
              <MascotaCallada value={ajustes.mascota === false}>
                <ProveedorDeshacer>
                  <Casa ajustes={ajustes} alAjustar={ajustar} />
                </ProveedorDeshacer>
              </MascotaCallada>
            </ConColor>
          </ProveedorCuenta>
        </ProveedorIdioma>
      )}
    </View>
  )
}
