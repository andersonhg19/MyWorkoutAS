/* Todo lo que la web le pide al servidor con sesión. */
import type { SesionGuardada } from '@logica/almacen'
import type { Medida } from '@logica/cuerpo'
import type { Metas, Metrica, Totales } from '@logica/metas'
import type { MiPlan } from '@logica/miPlan'
import type { Muestra } from '@sesion'

import type { NivelDeclarado, RespuestasCribado } from '../planes'
import type { Servicio } from './api'

/** Lo que la persona dice que busca en el formulario. No elige el plan: lo elige ella en Planes. */
export type ObjetivoDeclarado =
  'habito' | 'peso' | 'resistencia' | 'cinco_k' | 'diez_k' | 'vo2' | 'montana' | 'poco_tiempo' | 'mantener'

export interface Casa {
  nombre: string
  codigo: string
  zona: string
}
export interface Perfil {
  nombre: string
  nacimiento: number
  sexo: 'M' | 'F' | 'X'
  pesoKg: number
  alturaCm: number
  velMax: number
  inclMax: number
  diasSemana: 2 | 3 | 4 | 5
  enTabla: boolean
  entreno: {
    nivel: NivelDeclarado
    objetivo: ObjetivoDeclarado
    minutos: number
    corre: boolean
    cribado: RespuestasCribado
    /** km/h, dichos por la persona. Sin ellos se estiman. */
    ritmoCaminar?: number
    ritmoTrotar?: number
    ritmo5k?: number
    /** Meta de peso que se pone la persona, en kg. */
    metaPesoKg?: number
    /** Metas de cada día y de la semana que pone la persona en "Mis metas". */
    metas?: Metas
    /** El color que eligió para la app. */
    tema?: string
  }
  plan?: MiPlan | null
  casa?: Casa | null
}
export interface Semana {
  lunes: string
  meta: number
  metaMinutos: number
  dias: number
  minutos: number
  puntos: number
  cumplida: boolean
  conPausa: boolean
  primera: boolean
}
export interface Pausa {
  desde: string
  hasta: string
  motivo?: string | null
}
export interface RachaDias {
  /** Días con los anillos cerrados, sin fallar una semana. */
  dias: number
  mejor: number
  protectores: number
  hoyHecho: boolean
  hoyProtegido: boolean
  /** Las que rigen hoy; null = esa no la quiere. */
  metas: Record<Metrica, number | null>
  /** No ha puesto las suyas: son las que propone la app. */
  metasDePartida: boolean
  /** AAAA-MM-DD → lo hecho ese día. `parte`: 0 a 100, 100 = anillos cerrados. */
  actividad: Record<string, Totales & { parte: number }>
  protegidos: string[]
}
export interface MiSemana {
  hoy: string
  semana: Semana
  minutosPorDia: number[]
  racha: {
    semanas: number
    mejor: number
    cumplidas: number
    comodines: number
    enRegreso: boolean
    ultimoPaso: 'SUMA' | 'NEUTRA' | 'COMODIN' | 'REGRESO' | 'ROTA' | 'VACIA'
  }
  pausa: Pausa | null
  ultimas: Semana[]
  rachaDias?: RachaDias
}
export interface FilaTabla {
  nombre: string
  yo: boolean
  estado: 'ACTIVA' | 'PRIMERA_SEMANA' | 'EN_PAUSA'
  lugar: number | null
  puntos: number | null
  dias: number
  meta: number
  racha?: number
}
export interface SemanaCasa {
  nombre: string
  codigo: string
  lunes: string
  reto: { meta: number; avance: number; logrado: boolean } | null
  tabla: FilaTabla[]
  rachaCasa?: number | null
}
export interface SesionServidor {
  id: string
  inicio: string
  fin: string
  dia: string
  segundos: number
  distanciaM: number
  desnivelM: number
  kcal: number
  pasos: number | null
  segundosActivos: number | null
  pulsoMedio: number | null
  pulsoMax: number | null
  nombre: string
  manual: boolean
  sensacion: Sensacion | null
  muestras: Muestra[] | null
}
export type Sensacion = 'facil' | 'bien' | 'cansancio' | 'dolor'
export type Protocolo = '12:12' | '14:10' | '16:8' | '18:6' | '20:4' | '23:1' | 'libre'
export interface Ayuno {
  id: string
  protocolo: Protocolo
  metaHoras: number
  inicio: string
  fin: string | null
  /** Empezó solo al terminar de comer. */
  automatico?: boolean
}
export interface DiaDeCiclo {
  fecha: string
  /** 0 sin regla, 1 leve, 2 media, 3 abundante. */
  regla: 0 | 1 | 2 | 3
  sintomas: Sintoma[]
  energia: 1 | 2 | 3 | 4 | 5 | null
}
export type Sintoma =
  | 'colicos'
  | 'cansancio'
  | 'dolor_cabeza'
  | 'hinchazon'
  | 'dolor_espalda'
  | 'sensibilidad'
  | 'animo_bajo'
  | 'nauseas'
  | 'sueno_malo'
export type TipoComida = 'comida' | 'snack' | 'bebida' | 'sin_calorias'
/** Una comida: de «Voy a comer» (momento) a «Terminé de comer» (fin; null = comiendo). Ver documentación/ayuno-comidas.md. */
export interface Comida {
  id: string
  momento: string
  fin?: string | null
  /** Se cerró sola a las 2 h, con fin estimado. */
  finAuto?: boolean
  /** Solo se marcó «Terminé»: la hora de inicio es estimada. */
  sinInicio?: boolean
  tipo: TipoComida
  nota?: string | null
}
/** El horario habitual: protocolo y hora local (HH:MM) a la que suele empezar a ayunar. */
export interface HorarioAyuno {
  protocolo: Exclude<Protocolo, 'libre'>
  metaHoras: number
  inicioLocal: string
}

export interface MisAyunos {
  activo: Ayuno | null
  historial: Ayuno[]
  /** Las de las últimas 2 semanas, de la más nueva a la más vieja. */
  comidas?: Comida[]
  horario?: HorarioAyuno | null
}
export interface Pagina<T> {
  content: T[]
  page: number
  totalElements: number
  totalPages: number
}
export interface Reloj {
  vinculado: boolean
  tema: string | null
  enlace: string | null
  atajoUrl: string | null
  ultimoAviso: string | null
  ultimoArranque: string | null
  ultimoFin?: string | null
}
export type PoseFoto = 'frente' | 'lado' | 'espalda'
export interface Foto {
  id: string
  fecha: string
  pose: PoseFoto
  tipo?: string | null
  /** base64; solo al pedir una foto. */
  datos?: string | null
}
export interface Recordatorio {
  activo: boolean
  dias: number[]
  hora: string
  que: string
  planB: string
  apagadoSolo?: boolean | null
}
export interface CuentaAdmin {
  id: number
  name: string
  email: string
  alias: string | null
  active: boolean
  roles: string[]
}

type Pedir = <T>(servicio: Servicio, ruta: string, cuerpo?: unknown) => Promise<T>

const pulsosDe = (m: Muestra[]) => m.flatMap((x) => (x.p && x.p >= 30 && x.p <= 230 ? [x.p] : []))

export const aServidor = (s: SesionGuardada) => {
  const pulsos = pulsosDe(s.muestras)
  return {
    id: s.id,
    inicio: s.inicio,
    fin: s.fin,
    segundos: s.segundos,
    distanciaM: s.distanciaM,
    desnivelM: s.desnivelM,
    kcal: s.kcal,
    pulsoMedio: pulsos.length ? Math.round(pulsos.reduce((a, b) => a + b, 0) / pulsos.length) : null,
    pulsoMax: pulsos.length ? Math.max(...pulsos) : null,
    nombre: s.nombre.trim().slice(0, 120) || 'Entreno',
    planRef: s.planRef ?? null,
    manual: s.manual ?? false,
    sensacion: s.sensacion ?? null,
    muestras: s.muestras,
    pasos: s.pasos ?? null,
    segundosActivos: s.segundosActivos ?? null,
  }
}

/** Lo que una pantalla puede pedirle al servidor. */
export type Api = ApiCasa

export const crearCasa = (pedir: Pedir) => {
  const e = <T>(ruta: string, cuerpo?: unknown) => pedir<T>('ENTRENO-SERVICE', ruta, cuerpo)
  const a = <T>(ruta: string, cuerpo?: unknown) => pedir<T>('ADMINISTRATION-SERVICE', ruta, cuerpo)
  return {
    perfil: () => e<Perfil | null>('/perfil/mio'),
    guardarPerfil: (p: Perfil) => e<Perfil>('/perfil/save', p),
    guardarPlan: (p: MiPlan | null) => e<Perfil>('/perfil/plan', p ?? {}),
    crearCasa: (nombre: string) => e<Casa>('/casa/save', { nombre }),
    unirse: (codigo: string) => e<Casa>('/casa/unirse', { codigo }),
    codigoNuevo: () => e<Casa>('/casa/codigo'),
    salirDeCasa: () => e<boolean>('/casa/salir'),
    miSemana: () => e<MiSemana>('/semana/mia'),
    usarProtector: () => e<MiSemana>('/semana/protector'),
    devolverProtector: () => e<MiSemana>('/semana/protector/quitar'),
    /** Cada medalla nueva da un protector. Responde cuántas eran nuevas. */
    anotarMedallas: (medallas: string[]) => e<number>('/semana/medallas', { medallas }),
    semanaCasa: () => e<SemanaCasa | null>('/semana/casa'),
    pausar: (p: Pausa) => e<Pausa>('/pausa/save', p),
    terminarPausa: () => e<boolean>('/pausa/terminar'),
    guardarSesion: (s: SesionGuardada) => e<SesionServidor>('/sesion/save', aServidor(s)),
    historial: (page: number) => e<Pagina<SesionServidor>>('/sesion/all', { page, size: 20 }),
    sesion: (id: string) => e<SesionServidor>(`/sesion/get/${id}`),
    sensacion: (id: string, sensacion: Sensacion) => e<SesionServidor>(`/sesion/sensacion/${id}`, { sensacion }),
    borrarSesion: (id: string) => e<boolean>(`/sesion/delete/${id}`),
    reloj: () => e<Reloj>('/reloj/estado'),
    bitacoraCinta: (lineas: string[]) => e<number>('/diagnostico/cinta', { lineas }),
    ayunos: () => e<MisAyunos>('/ayuno/mio'),
    diasDeCiclo: () => e<DiaDeCiclo[]>('/ciclo/dia/all'),
    guardarDiaDeCiclo: (d: DiaDeCiclo) => e<DiaDeCiclo>('/ciclo/dia/save', d),
    borrarDiaDeCiclo: (fecha: string) => e<boolean>(`/ciclo/dia/delete/${fecha}`),
    empezarAyuno: (protocolo: Protocolo, metaHoras: number, inicio?: string) =>
      e<Ayuno>('/ayuno/empezar', { protocolo, metaHoras, inicio: inicio ?? null }),
    terminarAyuno: (hora?: string) => e<Ayuno | null>('/ayuno/terminar', { hora: hora ?? null }),
    inicioAyuno: (hora: string) => e<Ayuno>('/ayuno/inicio', { hora }),
    descartarAyuno: () => e<boolean>('/ayuno/descartar'),
    borrarAyuno: (id: string) => e<boolean>(`/ayuno/delete/${id}`),
    editarAyuno: (id: string, inicio: string, fin: string) => e<Ayuno>(`/ayuno/editar/${id}`, { inicio, fin }),
    ayunoOlvidado: (protocolo: Protocolo, metaHoras: number, inicio: string, fin: string) =>
      e<Ayuno>('/ayuno/olvidado', { protocolo, metaHoras, inicio, fin }),
    /** «Voy a comer»: corta el ayuno en marcha y abre la comida. */
    voyAComer: (momento?: string, tipo?: TipoComida) =>
      e<MisAyunos>('/ayuno/comer/empezar', { momento: momento ?? null, tipo: tipo ?? null }),
    /** «Terminé de comer»: cierra la comida (o la anota entera) y empieza el ayuno automático. */
    termineDeComer: (momento?: string, empezo?: string, tipo?: TipoComida) =>
      e<MisAyunos>('/ayuno/comer/terminar', { momento: momento ?? null, empezo: empezo ?? null, tipo: tipo ?? null }),
    deshacerComida: () => e<MisAyunos>('/ayuno/comer/deshacer'),
    comidaPasada: (inicio: string, fin: string) => e<MisAyunos>('/ayuno/comida/pasada', { inicio, fin }),
    editarComida: (id: string, inicio: string, fin: string) =>
      e<MisAyunos>(`/ayuno/comida/editar/${id}`, { inicio, fin }),
    anotarComida: (tipo: TipoComida, momento?: string, nota?: string) =>
      e<Comida>('/ayuno/comida/crear', { tipo, momento: momento ?? null, nota: nota ?? null }),
    borrarComida: (id: string) => e<boolean>(`/ayuno/comida/delete/${id}`),
    guardarHorarioAyuno: (h: HorarioAyuno) => e<HorarioAyuno>('/ayuno/horario/guardar', h),
    quitarHorarioAyuno: () => e<boolean>('/ayuno/horario/delete'),
    vincularReloj: () => e<Reloj>('/reloj/vincular'),
    desvincularReloj: () => e<boolean>('/reloj/desvincular'),
    empezarReloj: (tipo: 'caminar' | 'correr' | 'prueba') => e<boolean>('/reloj/empezar', { tipo }),
    medidas: () => e<Medida[]>('/cuerpo/medida/all'),
    guardarMedida: (m: Medida) => e<Medida>('/cuerpo/medida/save', m),
    borrarMedida: (fecha: string) => e<boolean>(`/cuerpo/medida/delete/${fecha}`),
    fotos: () => e<Foto[]>('/cuerpo/foto/all'),
    foto: (id: string) => e<Foto>(`/cuerpo/foto/get/${id}`),
    subirFoto: (f: { fecha: string; pose: PoseFoto; tipo: string; datos: string }) => e<Foto>('/cuerpo/foto/save', f),
    borrarFoto: (id: string) => e<boolean>(`/cuerpo/foto/delete/${id}`),
    recordatorio: () => e<Recordatorio | null>('/recordatorio/mio'),
    guardarRecordatorio: (r: Recordatorio) => e<Recordatorio>('/recordatorio/save', r),
    exportarCuenta: () => e<Record<string, unknown>>('/cuenta/exportar'),
    borrarCuenta: (clave: string) => e<unknown>('/cuenta/borrar', { clave }),
    cuentas: () => a<{ list: CuentaAdmin[] }>('/admin/users/all', { page: 0, size: 100 }),
    crearCuenta: (c: { name: string; email: string; alias: string; password: string }) =>
      a<CuentaAdmin>('/admin/users/save', c),
    activarCuenta: (id: number, activa: boolean) =>
      a<CuentaAdmin>(`/admin/users/${id}/${activa ? 'activate' : 'deactivate'}`),
    guardarTexto: (clave: string, idioma: string, texto: string) =>
      pedir<unknown>('LANGUAGE-SERVICE', '/admin/language/save', { clave, idioma, texto }),
  }
}
export type ApiCasa = ReturnType<typeof crearCasa>
