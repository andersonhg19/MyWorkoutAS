import React, { useCallback, useEffect, useRef, useState } from 'react'

import { View } from 'react-native'

import { ArchivoNarrow_700Bold } from '@expo-google-fonts/archivo-narrow/700Bold'
import { Archivo_500Medium } from '@expo-google-fonts/archivo/500Medium'
import { Archivo_700Bold } from '@expo-google-fonts/archivo/700Bold'
import { useFonts } from 'expo-font'
import { StatusBar } from 'expo-status-bar'

import { Cinta, SimuladorCinta, abrirEnlace, conectarCinta, elegirCinta } from '@cinta'
import {
  AJUSTES_INICIALES,
  Ajustes,
  SesionGuardada,
  guardarAjustes,
  guardarSesion,
  leerAjustes,
  leerSesiones,
} from '@logica/almacen'
import { Consola } from '@pantallas/Consola'
import { Hoy } from '@pantallas/Hoy'
import { Resumen } from '@pantallas/Resumen'
import { SensorPulso, conectarPulso } from '@sensores/pulso'
import { Entreno, Sesion, Tramo, aplanar } from '@sesion'
import { useColores } from '@tema'

interface EnCurso {
  sesion: Sesion
  nombre: string
  tramos: Tramo[]
  cinta: Cinta
  prueba: boolean
}

const MAX_DIAGNOSTICO = 40
const SESION_MINIMA_S = 10
const mensaje = (e: unknown) => (e instanceof Error ? e.message : 'Algo falló al hablar con la cinta')

export default function App() {
  const [fuentes, errorFuentes] = useFonts({ Archivo_500Medium, Archivo_700Bold, ArchivoNarrow_700Bold })
  const c = useColores()
  const [ajustes, setAjustes] = useState<Ajustes>(AJUSTES_INICIALES)
  const [sesiones, setSesiones] = useState<SesionGuardada[]>([])
  const [cinta, setCinta] = useState<Cinta | null>(null)
  const [prueba, setPrueba] = useState(false)
  const [conectando, setConectando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [diagnostico, setDiagnostico] = useState<string[]>([])
  const [curso, setCurso] = useState<EnCurso | null>(null)
  const [resumen, setResumen] = useState<{ sesion: SesionGuardada; guardado: boolean } | null>(null)
  const sensor = useRef<SensorPulso | null>(null)

  useEffect(() => {
    void leerAjustes().then(setAjustes)
    void leerSesiones().then(setSesiones)
  }, [])

  const anotar = useCallback((linea: string) => {
    const hora = new Date().toLocaleTimeString('es-CO')
    setDiagnostico((d) => [...d, `${hora} ${linea}`].slice(-MAX_DIAGNOSTICO))
  }, [])

  const conectar = async (dePrueba: boolean): Promise<Cinta | null> => {
    setError(null)
    setConectando(true)
    try {
      const equipo = dePrueba ? null : await elegirCinta()
      if (!dePrueba && !equipo) return null
      const enlace = equipo ? await abrirEnlace(equipo) : new SimuladorCinta()
      const nueva = await conectarCinta(enlace, ajustes.protocolo)
      nueva.alDiagnosticar(anotar)
      nueva.alCortarse(() => setCinta((actual) => (actual === nueva ? null : actual)))
      setCinta(nueva)
      setPrueba(dePrueba)
      return nueva
    } catch (e) {
      setError(mensaje(e))
      return null
    } finally {
      setConectando(false)
    }
  }

  const elegir = (e: Entreno | null) => {
    if (!cinta) return
    setError(null)
    try {
      const tramos = e ? aplanar(e, cinta.limites, ajustes).tramos : []
      const sesion = new Sesion({
        cinta,
        pesoKg: ajustes.pesoKg,
        tramos,
        velocidadInicial: Math.min(3, ajustes.velMax),
      })
      setCurso({ nombre: e?.name ?? 'Entreno libre', tramos, sesion, cinta, prueba })
    } catch (x) {
      setError(mensaje(x))
    }
  }

  const terminar = async () => {
    if (!curso) return
    const { sesion: s, nombre } = curso
    s.terminar()
    setCurso(null)
    setError(null)
    const e = s.estado
    if (e.segundos < SESION_MINIMA_S) return
    const guardada: SesionGuardada = {
      id: s.inicio.toISOString(),
      inicio: s.inicio.toISOString(),
      fin: new Date().toISOString(),
      nombre: curso.prueba ? `${nombre} (prueba)` : nombre,
      segundos: Math.round(e.segundos),
      distanciaM: Math.round(e.distanciaM),
      desnivelM: Math.round(e.desnivelM),
      kcal: Math.round(e.kcal),
      muestras: s.muestras,
    }
    const guardado = await guardarSesion(guardada).then(
      () => true,
      () => false,
    )
    setResumen({ sesion: guardada, guardado })
    setSesiones(await leerSesiones())
  }

  const reconectar = async () => {
    if (!curso) return
    const nueva = await conectar(curso.prueba)
    if (!nueva) return
    curso.sesion.cambiarCinta(nueva)
    setCurso({ ...curso, cinta: nueva })
  }

  const conectarSensor = async () => {
    if (!curso) return
    setError(null)
    try {
      sensor.current?.desconectar()
      sensor.current = await conectarPulso(
        (ppm) => curso.sesion.recibirPulso(ppm),
        () => anotar('El sensor de pulso se desconectó'),
      )
    } catch (e) {
      setError(mensaje(e))
    }
  }

  const pantalla = () => {
    if (!fuentes && !errorFuentes) return null
    if (curso) {
      return (
        <Consola
          sesion={curso.sesion}
          cinta={curso.cinta}
          nombre={curso.nombre}
          tramos={curso.tramos}
          topes={ajustes}
          voz={ajustes.voz}
          aviso={error}
          reconectando={conectando}
          alTerminar={() => void terminar()}
          alReconectar={() => void reconectar()}
          alConectarPulso={() => void conectarSensor()}
        />
      )
    }
    if (resumen) return <Resumen {...resumen} alCerrar={() => setResumen(null)} />
    return (
      <Hoy
        cinta={cinta}
        conectando={conectando}
        error={error}
        ajustes={ajustes}
        sesiones={sesiones}
        diagnostico={diagnostico}
        alConectar={(dePrueba) => void conectar(dePrueba)}
        alDesconectar={() => {
          cinta?.desconectar()
          setCinta(null)
        }}
        alElegir={elegir}
        alAjustar={(a) => {
          setAjustes(a)
          void guardarAjustes(a)
        }}
      />
    )
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.fondo }}>
      <StatusBar style="auto" />
      {pantalla()}
    </View>
  )
}
