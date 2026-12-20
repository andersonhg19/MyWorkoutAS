/* La cinta conectada y el entreno en curso. Vive en la raíz: ninguna pantalla puede soltar la banda andando. */
import { useCallback, useEffect, useRef, useState } from 'react'

import { Cinta, SimuladorCinta, abrirEnlace, conectarCinta, elegirCinta } from '@cinta'
import { anotarCinta, tomarBitacora } from '@cinta/bitacora'
import { useCuenta } from '@contextos/Cuenta'
import { useT } from '@contextos/Idioma'
import {
  Ajustes,
  SesionGuardada,
  guardarBorrador,
  guardarSesion,
  guardarVisto,
  leerSesiones,
  leerVisto,
  recuperarBorradores,
} from '@logica/almacen'
import { textoDeError } from '@logica/errores'
import { uuid } from '@logica/formato'
import type { Meta } from '@logica/meta'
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
  /** Entreno libre con meta: minutos, km, kcal o pasos. */
  meta?: Meta
  /** Lo arrancó el reloj: no se le vuelve a avisar y para cuando el reloj termina. */
  desdeReloj?: boolean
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
/** Cada cuánto mira si el reloj empezó o terminó. */
const MIRAR_RELOJ_MS = 3000
const MANDAR_BITACORA_MS = 5000
/** El texto del error tal cual; si no trae, al menos su nombre, para saber qué pasó. */
const mensaje = (e: unknown) =>
  e instanceof Error && e.message ? e.message : `Algo falló con la cinta. ${textoDeError(e)}`

const aGuardada = ({ id, usuario, sesion: s, nombre, entreno, prueba }: EnCurso): SesionGuardada => ({
  id,
  inicio: s.inicio.toISOString(),
  fin: new Date().toISOString(),
  nombre: prueba ? `${nombre} (prueba)` : nombre,
  segundos: Math.round(s.estado.segundos),
  distanciaM: Math.round(s.estado.distanciaM),
  desnivelM: Math.round(s.estado.desnivelM),
  kcal: Math.round(s.estado.kcal),
  pasos: s.estado.pasos > 0 ? Math.round(s.estado.pasos) : undefined,
  segundosActivos: Math.round(s.estado.segundosActivos),
  muestras: s.muestras,
  planRef: entreno?.id.slice(0, 60),
  prueba,
  usuario,
  estado: usuario === undefined ? undefined : 'pendiente',
})

export const useEntreno = (ajustes: Ajustes) => {
  const t = useT()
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
      /* Lo técnico queda en la bitácora; la persona lee qué hacer. */
      setError(
        t(
          'cinta.no_conecto',
          'No se pudo conectar. Enciende el Bluetooth, acerca el teléfono a la caminadora y prueba otra vez.',
        ),
      )
      anotarCinta(`!! al conectar: ${textoDeError(e)}`)
      const lineas = tomarBitacora()
      if (api && !dePrueba && lineas.length) void api.bitacoraCinta(lineas).catch(() => undefined)
      return null
    } finally {
      setConectando(false)
    }
  }

  /** `entreno` null = libre. Si no hay cinta, primero la pide. */
  const empezar = async (entreno: Entreno | null, op: { meta?: Meta; desdeReloj?: boolean } = {}) => {
    const usar = cinta ?? (await conectar(false))
    if (!usar) return
    setError(null)
    try {
      const tramos = entreno ? aplanar(entreno, usar.limites, ajustes).tramos : []
      const sesion = new Sesion({
        cinta: usar,
        pesoKg: ajustes.pesoKg,
        alturaCm: ajustes.alturaCm,
        tramos,
        velocidadInicial: Math.min(3, ajustes.velMax),
        visto: prueba.current ? null : await leerVisto(),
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
        meta: entreno ? undefined : op.meta,
        desdeReloj: op.desdeReloj,
      })
      if (op.desdeReloj) await sesion.empezar()
    } catch (e) {
      setError(mensaje(e))
    }
  }

  /* El reloj empieza a grabar cuando la banda arranca, no al abrir la consola. Si el aviso falla, se entrena igual. */
  const sesion = curso?.sesion
  const corriendo = !!curso?.tramos.some((t) => t.intencion === 'correr')
  const dePrueba = curso?.prueba
  const desdeReloj = curso?.desdeReloj
  useEffect(() => {
    if (!sesion || !api || dePrueba || desdeReloj) return
    let avisado = false
    return sesion.alCambiar(() => {
      const { fase, lectura } = sesion.estado
      if (avisado || (fase !== 'andando' && lectura.estado !== 'cuenta')) return
      avisado = true
      void api.empezarReloj(corriendo ? 'correr' : 'caminar').catch(() => undefined)
    })
  }, [sesion, api, corriendo, dePrueba, desdeReloj])

  /*
   * Al revés: la persona empieza en el reloj y su Atajo avisa al servidor. Con la cinta conectada y la web
   * abierta, la banda arranca sola con lo que proponga la pantalla; al terminar en el reloj, para.
   */
  const paraElReloj = useRef<Entreno | null>(null)
  const visto = useRef<{ arranque?: string | null; fin?: string | null } | null>(null)
  const alReloj = useRef<(r: { ultimoArranque: string | null; ultimoFin?: string | null }) => void>(() => undefined)
  alReloj.current = (r) => {
    const antes = visto.current
    visto.current = { arranque: r.ultimoArranque, fin: r.ultimoFin }
    if (!antes) return
    const actual = vigente.current
    if (r.ultimoArranque && r.ultimoArranque !== antes.arranque && !actual && cinta) {
      void empezar(paraElReloj.current, { desdeReloj: true })
    } else if (r.ultimoFin && r.ultimoFin !== antes.fin && actual) {
      /* Para la banda y, ya quieta, guarda: igual que tocar STOP y luego Terminar. */
      const ses = actual.sesion
      let listo = false
      const cerrar = () => {
        if (listo || ses.estado.lectura.velocidad > 0 || ses.estado.deteniendo) return
        listo = true
        quitar()
        void terminarYa.current()
      }
      const quitar = ses.alCambiar(cerrar)
      void ses.parar().then(cerrar, () => undefined)
    }
  }
  const hayCinta = !!cinta
  /* Mientras haya cinta de verdad, lo que habló con ella va al servidor de la casa cada 5 s, para depurar. */
  useEffect(() => {
    if (!api || !hayCinta || dePrueba) return
    const mandar = () => {
      const lineas = tomarBitacora()
      if (lineas.length) void api.bitacoraCinta(lineas).catch(() => undefined)
    }
    const t = setInterval(mandar, MANDAR_BITACORA_MS)
    return () => {
      clearInterval(t)
      mandar()
    }
  }, [api, hayCinta, dePrueba])
  useEffect(() => {
    if (!api || !hayCinta || dePrueba) return
    let vivo = true
    const mirar = () => {
      if (document.visibilityState !== 'visible') return
      void api.reloj().then(
        (r) => (vivo && r.vinculado ? alReloj.current(r) : undefined),
        () => undefined,
      )
    }
    mirar()
    const t = setInterval(mirar, MIRAR_RELOJ_MS)
    return () => {
      vivo = false
      clearInterval(t)
    }
  }, [api, hayCinta, dePrueba])
  const id = curso?.id
  useEffect(() => {
    if (!id || dePrueba) return
    const guardar = () => {
      const c = vigente.current
      if (c?.id === id && c.sesion.estado.segundos >= SESION_MINIMA_S) {
        void guardarBorrador(aGuardada(c)).catch(() => undefined)
        void guardarVisto(c.sesion.visto()).catch(() => undefined)
      }
    }
    const r = setInterval(guardar, BORRADOR_CADA_MS)
    /* Al pasar a otra app el teléfono puede cerrar la página sin avisar: se guarda antes. */
    const alIrse = () => document.visibilityState === 'hidden' && guardar()
    document.addEventListener('visibilitychange', alIrse)
    window.addEventListener('pagehide', guardar)
    return () => {
      clearInterval(r)
      document.removeEventListener('visibilitychange', alIrse)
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
    if (s.estado.segundos < SESION_MINIMA_S) {
      /* Se dice: un entreno que desaparece sin explicación parece un fallo. */
      setError(`Duró menos de ${SESION_MINIMA_S} s: no se guardó.`)
      return
    }
    const hecha = aGuardada(curso)
    if (!curso.prueba) {
      const m = s.visto()
      anotarCinta(
        `resumen app: ${hecha.segundos}s ${hecha.distanciaM}m ${hecha.kcal}kcal ${hecha.pasos ?? 0}pasos · máquina: ${m ? `${m.segundos}s ${m.distanciaM}m ${m.kcal}kcal ${m.pasos}pasos` : 'sin contadores'}`,
      )
      await guardarVisto(m).catch(() => undefined)
    }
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

  const terminarYa = useRef(terminar)
  terminarYa.current = terminar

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
    /** Lo que arranca si la persona empieza en el reloj; null = libre. */
    ponerParaElReloj: (x: Entreno | null) => {
      paraElReloj.current = x
    },
    cerrarResumen: () => setTerminado(null),
  }
}
export type Entrenando = ReturnType<typeof useEntreno>
