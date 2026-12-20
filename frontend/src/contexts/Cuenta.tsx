import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

import {
  CuentaGuardada,
  escribir,
  guardarCuentas,
  leer,
  leerCuentas,
  leerSesiones,
  olvidarCopias,
  olvidarTodoDe,
} from '@logica/almacen'
import { subirPendientes } from '@logica/cola'
import { MiPlan, miPlanValido } from '@logica/miPlan'
import { olvidarTodo } from '@logica/recordar'
import { ErrorApi, SESION_VENCIDA, SIN_RED, Servicio, pedir } from '@servicios/api'
import { ApiCasa, Perfil, crearCasa } from '@servicios/casa'

interface RespuestaLogin {
  token: string
  userId: number
  name: string
  alias: string | null
  roles: string[]
}

interface ValorCuenta {
  listo: boolean
  cuentas: CuentaGuardada[]
  activa: CuentaGuardada | null
  api: ApiCasa | null
  /** undefined = todavía no se sabe; null = aún no llenó sus datos. */
  perfil: Perfil | null | undefined
  enLinea: boolean
  vencida: boolean
  pendientes: number
  /** Cambia cuando algo subió: lo que se esté viendo se vuelve a pedir. */
  version: number
  entrar: (usuario: string, clave: string) => Promise<void>
  elegir: (userId: number | null) => void
  salir: () => Promise<void>
  /** Cierra la sesión en todos los equipos, este incluido. */
  salirDeTodo: () => Promise<void>
  /** Borra la cuenta y todo lo suyo, aquí y en el servidor. Lanza si la clave no es. */
  borrarCuenta: (clave: string) => Promise<void>
  ponerPerfil: (p: Perfil) => void
  guardarPlan: (plan: MiPlan | null) => Promise<void>
  sincronizar: () => Promise<void>
  /** Solo sube los entrenos pendientes. */
  subir: () => Promise<void>
}

const CLAVE_ACTIVA = 'mwas.activa'
const REINTENTO_MS = 60000
/** El servidor entendió y dijo que no: 102 no existe, 120 dato inválido. Reintentar da lo mismo. */
const RECHAZO = new Set([102, 120, 400])
/** Un plan guardado que ya no existe en el catálogo (P1…P20) se trata como «sin plan». */
const conPlanValido = (p: Perfil): Perfil => ({ ...p, plan: miPlanValido(p.plan) })
const clavePerfil = (id: number) => `mwas.cache.${id}.perfil`
/** Avance del plan que aún no llegó al servidor. */
const clavePlan = (id: number) => `mwas.cache.${id}.plan`

const Contexto = createContext<ValorCuenta | null>(null)
/** Sin exigir el proveedor: para adornos como las fotos, que también se ven fuera de la sesión. */
export const useSexo = (): 'M' | 'F' | 'X' | undefined => useContext(Contexto)?.perfil?.sexo

export const useCuenta = (): ValorCuenta => {
  const v = useContext(Contexto)
  if (!v) throw new Error('useCuenta va dentro de ProveedorCuenta')
  return v
}

const aCuenta = (r: RespuestaLogin): CuentaGuardada => ({
  userId: r.userId,
  nombre: r.name,
  alias: r.alias ?? '',
  roles: r.roles,
  token: r.token,
})

/** Varias personas pueden tener sesión en la misma tablet: cambiar de una a otra es tocar su cara. */
export const ProveedorCuenta: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [listo, setListo] = useState(false)
  const [cuentas, setCuentas] = useState<CuentaGuardada[]>([])
  const [activaId, setActivaId] = useState<number | null>(null)
  const [perfil, setPerfil] = useState<Perfil | null | undefined>(undefined)
  const [enLinea, setEnLinea] = useState(true)
  const [vencida, setVencida] = useState(false)
  const [pendientes, setPendientes] = useState(0)
  const [version, setVersion] = useState(0)
  const tokens = useRef(new Map<number, string>())
  const actual = useRef<number | null>(null)
  const renovando = useRef(new Map<number, Promise<void>>())

  const guardar = useCallback((lista: CuentaGuardada[]) => {
    tokens.current = new Map(lista.map((x) => [x.userId, x.token]))
    setCuentas(lista)
    void guardarCuentas(lista)
  }, [])

  const activar = useCallback((id: number | null) => {
    /* Otra persona entra: no hereda los filtros ni pestañas de la anterior. */
    if (actual.current !== null && actual.current !== id) olvidarTodo()
    actual.current = id
    setActivaId(id)
    setPerfil(undefined)
    setVencida(false)
    setPendientes(0)
    void escribir(CLAVE_ACTIVA, id)
  }, [])

  useEffect(() => {
    const abrir = async () => {
      const lista = await leerCuentas()
      const id = await leer<number>(CLAVE_ACTIVA)
      tokens.current = new Map(lista.map((x) => [x.userId, x.token]))
      setCuentas(lista)
      if (id !== null && lista.some((x) => x.userId === id)) {
        actual.current = id
        setActivaId(id)
      }
      setListo(true)
    }
    void abrir()
  }, [])

  /** Un token nuevo; vale aunque el anterior haya caducado hace poco. Peticiones a la vez comparten la misma renovación. */
  const renovar = useCallback(
    (id: number): Promise<void> => {
      const enCurso = renovando.current.get(id)
      if (enCurso) return enCurso
      const pedirlo = async () => {
        const r = await pedir<RespuestaLogin>('AUTH-SERVICE', '/auth/renovar', {}, tokens.current.get(id))
        guardar((await leerCuentas()).map((x) => (x.userId === id ? aCuenta(r) : x)))
      }
      const p = pedirlo().finally(() => renovando.current.delete(id))
      renovando.current.set(id, p)
      return p
    },
    [guardar],
  )

  const api = useMemo(() => {
    if (activaId === null) return null
    const mia = () => actual.current === activaId
    return crearCasa(async <T,>(servicio: Servicio, ruta: string, cuerpo?: unknown) => {
      try {
        const enviar = () => pedir<T>(servicio, ruta, cuerpo, tokens.current.get(activaId))
        const r = await enviar().catch(async (e: unknown) => {
          if (!(e instanceof ErrorApi) || e.codigo !== SESION_VENCIDA) throw e
          await renovar(activaId)
          return enviar()
        })
        if (mia()) setEnLinea(true)
        return r
      } catch (e) {
        if (mia() && e instanceof ErrorApi) {
          setEnLinea(e.codigo !== SIN_RED)
          if (e.codigo === SESION_VENCIDA) setVencida(true)
        }
        throw e
      }
    })
  }, [activaId, renovar])

  const ponerPerfil = useCallback(
    (x: Perfil) => {
      const p = conPlanValido(x)
      /* Una respuesta lenta no puede poner los datos de una persona en la pantalla de otra. */
      if (actual.current === activaId) setPerfil(p)
      if (activaId !== null) void escribir(clavePerfil(activaId), p)
    },
    [activaId],
  )

  const subir = useCallback(async () => {
    if (!api || activaId === null) return
    const antes = (await leerSesiones()).filter((x) => x.usuario === activaId && x.estado === 'pendiente').length
    const quedan = await subirPendientes(activaId, api)
    if (actual.current !== activaId) return
    setPendientes(quedan)
    if (quedan < antes) setVersion((n) => n + 1)
  }, [api, activaId])

  const sincronizar = useCallback(async () => {
    if (!api || activaId === null) return
    const mia = () => actual.current === activaId
    try {
      const avance = await leer<{ plan: MiPlan | null }>(clavePlan(activaId))
      if (avance) {
        try {
          await api.guardarPlan(avance.plan)
        } catch (e) {
          /* Un avance que el servidor no acepta fallaría siempre y no dejaría subir nada más: se suelta. */
          if (!(e instanceof ErrorApi) || !RECHAZO.has(e.codigo)) throw e
        }
        await escribir(clavePlan(activaId), null)
      }
      const p = await api.perfil()
      if (!mia()) return
      /* Si el plan avanzó mientras tanto, manda lo de aquí. */
      const nuevo = await leer<{ plan: MiPlan | null }>(clavePlan(activaId))
      if (p) ponerPerfil(nuevo ? { ...p, plan: nuevo.plan } : p)
      else setPerfil(null)
      await subir()
    } catch {
      /* Sin conexión se sigue con la copia del dispositivo. */
      const copia = await leer<Perfil>(clavePerfil(activaId))
      if (mia()) setPerfil((p) => p ?? (copia && conPlanValido(copia)) ?? undefined)
    }
  }, [api, activaId, ponerPerfil, subir])

  const guardarPlan = useCallback(
    async (plan: MiPlan | null) => {
      if (!api || activaId === null || !perfil) return
      ponerPerfil({ ...perfil, plan })
      await escribir(clavePlan(activaId), { plan })
      try {
        await api.guardarPlan(plan)
        await escribir(clavePlan(activaId), null)
      } catch {
        /* Sube en la próxima sincronización. */
      }
    },
    [api, activaId, perfil, ponerPerfil],
  )

  /* Al abrir: lo guardado al instante, un token nuevo y después lo del servidor. */
  useEffect(() => {
    if (activaId === null) return
    const abrir = async () => {
      const copia = await leer<Perfil>(clavePerfil(activaId))
      if (copia && actual.current === activaId) setPerfil((p) => p ?? conPlanValido(copia))
      try {
        await renovar(activaId)
      } catch {
        /* Si de verdad venció, la primera petición lo dirá. */
      }
      await sincronizar()
    }
    void abrir()
  }, [activaId, renovar, sincronizar])

  useEffect(() => {
    if (enLinea && pendientes === 0) return
    const r = setInterval(() => void sincronizar(), REINTENTO_MS)
    return () => clearInterval(r)
  }, [enLinea, pendientes, sincronizar])

  const entrar = useCallback(
    async (usuario: string, clave: string) => {
      const r = await pedir<RespuestaLogin>('AUTH-SERVICE', '/auth/login', { usuario: usuario.trim(), password: clave })
      guardar([...(await leerCuentas()).filter((x) => x.userId !== r.userId), aCuenta(r)])
      activar(r.userId)
    },
    [activar, guardar],
  )

  /** Quita la cuenta de este equipo. */
  const quitarDeAqui = useCallback(
    async (olvidar: (id: number) => Promise<void>) => {
      guardar((await leerCuentas()).filter((x) => x.userId !== activaId))
      if (activaId !== null) await olvidar(activaId).catch(() => undefined)
      activar(null)
    },
    [activaId, activar, guardar],
  )

  const salir = useCallback(async () => {
    const token = activaId === null ? undefined : tokens.current.get(activaId)
    /* El servidor deja de aceptar este token. Sin red se sale igual de aquí. */
    if (token) void pedir('AUTH-SERVICE', '/auth/salir', {}, token).catch(() => undefined)
    await quitarDeAqui(olvidarCopias)
  }, [activaId, quitarDeAqui])

  const salirDeTodo = useCallback(async () => {
    if (activaId === null) return
    await renovar(activaId).catch(() => undefined)
    await pedir('AUTH-SERVICE', '/auth/salir-de-todo', {}, tokens.current.get(activaId))
    await quitarDeAqui(olvidarCopias)
  }, [activaId, renovar, quitarDeAqui])

  const borrarCuenta = useCallback(
    async (clave: string) => {
      await api?.borrarCuenta(clave)
      await quitarDeAqui(olvidarTodoDe)
    },
    [api, quitarDeAqui],
  )

  const valor = useMemo<ValorCuenta>(
    () => ({
      listo,
      cuentas,
      activa: cuentas.find((x) => x.userId === activaId) ?? null,
      api,
      perfil,
      enLinea,
      vencida,
      pendientes,
      version,
      entrar,
      elegir: activar,
      salir,
      salirDeTodo,
      borrarCuenta,
      ponerPerfil,
      guardarPlan,
      sincronizar,
      subir,
    }),
    [
      listo,
      cuentas,
      activaId,
      api,
      perfil,
      enLinea,
      vencida,
      pendientes,
      version,
      entrar,
      activar,
      salir,
      salirDeTodo,
      borrarCuenta,
      ponerPerfil,
      guardarPlan,
      sincronizar,
      subir,
    ],
  )
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}
