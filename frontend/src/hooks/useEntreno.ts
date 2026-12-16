/* La cinta conectada y el entreno en curso. Vive en la raíz: ninguna pantalla puede soltar la banda andando. */
import { useCallback, useEffect, useRef, useState } from 'react'

import { Cinta, SimuladorCinta, abrirEnlace, conectarCinta, elegirCinta } from '@cinta'
import { useCuenta } from '@contextos/Cuenta'
import {
  Ajustes,
  SesionGuardada,
  guardarBorrador,
  guardarSesion,
  leerSesiones,
  recuperarBorradores,
} from '@logica/almacen'
import { uuid } from '@logica/formato'
import { SensorPulso, conectarPulso } from '@sensores/pulso'
import { Entreno, Sesion, Tramo, aplanar } from '@sesion'

export interface EnCurso {
  /** El mismo desde que empieza: guardar dos veces no duplica. */
  id: string
  usuario?: number
  sesion: Sesion
  entreno: Entreno | null
  nombre: string
  tramos: Tramo[]
  cinta: Cinta
  prueba: boolean
}
export interface Terminado {
  sesion: SesionGuardada
  entreno: Entreno | null
  guardado: 'servidor' | 'dispositivo' | 'no'
}

const MAX_DIAGNOSTICO = 40
const SESION_MINIMA_S = 10
const BORRADOR_CADA_MS = 20000
const REVISAR_BORRADORES_MS = 65000
const mensaje = (e: unknown) => (e instanceof Error ? e.message : 'Algo falló al hablar con la cinta')

const aGuardada = ({ id, usuario, sesion: s, nombre, entreno, prueba }: EnCurso): SesionGuardada => ({
  id,
  inicio: s.inicio.toISOString(),
  fin: new Date().toISOString(),
  nombre: prueba ? `${nombre} (prueba)` : nombre,
  segundos: Math.round(s.estado.segundos),
  distanciaM: Math.round(s.estado.distanciaM),
  desnivelM: Math.round(s.estado.desnivelM),
  kcal: Math.round(s.estado.kcal),
  muestras: s.muestras,
  planRef: entreno?.id.slice(0, 60),
  prueba,
  usuario,
  estado: usuario === undefined ? undefined : 'pendiente',
})

export const useEntreno = (ajustes: Ajustes) => {
  const { api, activa, subir } = useCuenta()
  const [cinta, setCinta] = useState<Cinta | null>(null)
  const [conectando, setConectando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [diagnostico, setDiagnostico] = useState<string[]>([])
  const [curso, setCurso] = useState<EnCurso | null>(null)
  const [terminado, setTerminado] = useState<Terminado | null>(null)
  /* Ref y no estado: conectar y empezar pueden ir en el mismo toque. */
  const prueba = useRef(false)
  const sensor = useRef<SensorPulso | null>(null)
  const vigente = useRef<EnCurso | null>(null)
  vigente.current = curso

  const anotar = useCallback((linea: string) => {
    const hora = new Date().toLocaleTimeString('es-CO')
    setDiagnostico((d) => [...d, `${hora} ${linea}`].slice(-MAX_DIAGNOSTICO))
  }, [])

  const conectar = async (dePrueba: boolean, todos = false): Promise<Cinta | null> => {
    setError(null)
    setConectando(true)
    try {
      const equipo = dePrueba ? null : await elegirCinta(todos)
      if (!dePrueba && !equipo) return null
      const enlace = equipo ? await abrirEnlace(equipo) : new SimuladorCinta()
      const nueva = await conectarCinta(enlace, ajustes.protocolo)
      nueva.alDiagnosticar(anotar)
      nueva.alCortarse(() => setCinta((x) => (x === nueva ? null : x)))
      setCinta(nueva)
      prueba.current = dePrueba
      return nueva
    } catch (e) {
      setError(mensaje(e))
      return null
    } finally {
      setConectando(false)
    }
  }

  /** `entreno` null = libre. Si no hay cinta, primero la pide. */
  const empezar = async (entreno: Entreno | null) => {
    const usar = cinta ?? (await conectar(false))
    if (!usar) return
    setError(null)
    try {
      const tramos = entreno ? aplanar(entreno, usar.limites, ajustes).tramos : []
      const sesion = new Sesion({
        cinta: usar,
        pesoKg: ajustes.pesoKg,
        tramos,
        velocidadInicial: Math.min(3, ajustes.velMax),
      })
      setCurso({
        id: uuid(),
        usuario: prueba.current ? undefined : activa?.userId,
        entreno,
        nombre: entreno?.name ?? 'Entreno libre',
        tramos,
        sesion,
        cinta: usar,
        prueba: prueba.current,
      })
    } catch (e) {
      setError(mensaje(e))
    }
  }

  /* El reloj empieza a grabar cuando la banda arranca, no al abrir la consola. Si el aviso falla, se entrena igual. */
  const sesion = curso?.sesion
  const corriendo = !!curso?.tramos.some((t) => t.intencion === 'correr')
  const dePrueba = curso?.prueba
  useEffect(() => {
    if (!sesion || !api || dePrueba) return
    let avisado = false
    return sesion.alCambiar(() => {
      const { fase, lectura } = sesion.estado
      if (avisado || (fase !== 'andando' && lectura.estado !== 'cuenta')) return
      avisado = true
      void api.empezarReloj(corriendo ? 'correr' : 'caminar').catch(() => undefined)
    })
  }, [sesion, api, corriendo, dePrueba])

  const id = curso?.id
  useEffect(() => {
    if (!id || dePrueba) return
    const guardar = () => {
      const c = vigente.current
      if (c?.id === id && c.sesion.estado.segundos >= SESION_MINIMA_S) {
        void guardarBorrador(aGuardada(c)).catch(() => undefined)
      }
    }
    const r = setInterval(guardar, BORRADOR_CADA_MS)
    window.addEventListener('pagehide', guardar)
    return () => {
      clearInterval(r)
      window.removeEventListener('pagehide', guardar)
    }
  }, [id, dePrueba])

  /* Lo que quedó a medias por un cierre pasa solo al historial. La segunda mirada es por si la página se recargó. */
  const alRecuperar = useRef(subir)
  alRecuperar.current = subir
  useEffect(() => {
    const revisar = () =>
      void recuperarBorradores(vigente.current?.id).then(
        (n) => (n > 0 ? alRecuperar.current() : undefined),
        () => undefined,
      )
    revisar()
    const r = setTimeout(revisar, REVISAR_BORRADORES_MS)
    return () => clearTimeout(r)
  }, [])

  const terminar = async () => {
    if (!curso) return
    const { sesion: s, entreno } = curso
    s.terminar()
    setCurso(null)
    setError(null)
    if (s.estado.segundos < SESION_MINIMA_S) return
    const hecha = aGuardada(curso)
    const aqui = await guardarSesion(hecha).then(
      () => true,
      () => false,
    )
    setTerminado({ sesion: hecha, entreno, guardado: aqui ? 'dispositivo' : 'no' })
    if (hecha.usuario === undefined || !aqui) return
    await subir()
    if ((await leerSesiones()).find((x) => x.id === hecha.id)?.estado === 'subida') {
      setTerminado((t) => (t?.sesion.id === hecha.id ? { ...t, guardado: 'servidor' } : t))
    }
  }

  const reconectar = async () => {
    if (!curso) return
    const nueva = await conectar(curso.prueba)
    /* Mientras conectaba pudo tocar "Terminar": ese entreno ya se guardó. */
    if (!nueva || vigente.current?.id !== curso.id) return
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

  const desconectar = () => {
    cinta?.desconectar()
    setCinta(null)
  }

  return {
    cinta,
    conectando,
    error,
    diagnostico,
    curso,
    terminado,
    conectar,
    desconectar,
    empezar,
    terminar,
    reconectar,
    conectarSensor,
    cerrarResumen: () => setTerminado(null),
  }
}
export type Entrenando = ReturnType<typeof useEntreno>
