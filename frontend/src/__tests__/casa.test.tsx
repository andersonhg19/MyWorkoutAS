/* Recorrido con un servidor de mentira que habla el mismo contrato (ResultDTO) que el de verdad. */
import React from 'react'

import AsyncStorage from '@react-native-async-storage/async-storage'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react-native'

import { aFecha } from '@logica/formato'

import App from '../../App'
import { CRIBADO } from '../planes'
import { olvidarSeccion } from '../screens/Planes'

jest.mock('expo-font', () => ({ useFonts: () => [true, null] }))

/* El simulador puesto en el lugar de la cinta de Bluetooth: para la app es una cinta de verdad. */
let cintaCerca = false
let mockSimulada: { arrancarDesdeLaMaquina: () => void } | null = null
const mockAbrir = jest.fn(() => (cintaCerca ? Promise.resolve() : Promise.reject(new Error('Bluetooth apagado'))))
jest.mock('@cinta/enlaceWeb', () => ({
  hayBluetooth: () => true,
  elegirCinta: async () => ({}),
  abrirEnlace: async () => {
    await mockAbrir()
    const { SimuladorCinta } = jest.requireActual<typeof import('../cinta/simulador')>('../cinta/simulador')
    const s = new SimuladorCinta()
    mockSimulada = s
    return s
  },
}))

const navegador = { addEventListener: jest.fn(), removeEventListener: jest.fn() }
Object.assign(globalThis, { document: { ...navegador, visibilityState: 'visible' } })
Object.assign(window, navegador)

const memoria = new Map<string, string>()
interface Llamada {
  ruta: string
  cuerpo: Record<string, unknown>
  token: string | null
}
let llamadas: Llamada[] = []
let conRed = true
type Respuesta = unknown | ((c: Record<string, unknown>) => unknown)
let servidor: Record<string, Respuesta> = {}
let medidas: Record<string, unknown>[] = []
let fotos: Record<string, unknown>[] = []
let ayunoAbierto: Record<string, unknown> | null = null
let ayunosHechos: Record<string, unknown>[] = []
let comidas: Record<string, unknown>[] = []
let horarioAyuno: Record<string, unknown> | null = null
/** El ayuno que «Voy a comer» cortó, para deshacer. */
let antes: Record<string, unknown> | null = null
const mio = () => ({ activo: ayunoAbierto, historial: ayunosHechos, comidas, horario: horarioAyuno })
class Fallo {
  constructor(
    readonly codigo: number,
    readonly http = 200,
  ) {}
}

const SEMANA = {
  hoy: '2026-03-04',
  semana: { lunes: '2026-03-02', meta: 3, metaMinutos: 60, dias: 2, minutos: 45, puntos: 69, cumplida: false },
  minutosPorDia: [20, 25, 0, 0, 0, 0, 0],
  racha: { semanas: 8, mejor: 14, cumplidas: 21, comodines: 1, enRegreso: false, ultimoPaso: 'SUMA' },
  pausa: null,
  ultimas: [],
  rachaDias: {
    dias: 12,
    mejor: 20,
    protectores: 1,
    hoyHecho: false,
    hoyProtegido: false,
    metas: { minutos: 20, kcal: 100, pasos: 2000, km: null },
    metasDePartida: true,
    actividad: {
      '2026-03-02': { minutos: 20, kcal: 110, pasos: 2300, km: 1.6, parte: 100 },
      '2026-03-03': { minutos: 25, kcal: 120, pasos: 2500, km: 1.9, parte: 100 },
      '2026-03-04': { minutos: 10, kcal: 50, pasos: 2000, km: 0.6, parte: 66 },
    },
    protegidos: ['2026-03-01'],
  },
}
const CASA = {
  nombre: 'La casa',
  codigo: 'ABCD2345',
  lunes: '2026-03-02',
  reto: { meta: 5, avance: 5, logrado: true },
  rachaCasa: 2,
  tabla: [
    { nombre: 'Ana', yo: true, estado: 'ACTIVA', lugar: 1, puntos: 100, dias: 3, meta: 3, racha: 4 },
    { nombre: 'Beto', yo: false, estado: 'EN_PAUSA', lugar: null, puntos: null, dias: 0, meta: 3 },
  ],
}

const conProtectores = (protectores: number, hoyProtegido = false) => ({
  ...SEMANA,
  rachaDias: { ...SEMANA.rachaDias, protectores, hoyProtegido },
})

beforeEach(() => {
  jest.useFakeTimers({ doNotFake: ['setImmediate'] })
  memoria.clear()
  ayunoAbierto = null
  ayunosHechos = []
  comidas = []
  antes = null
  horarioAyuno = null
  llamadas = []
  conRed = true
  jest.mocked(AsyncStorage.getItem).mockImplementation(async (k) => memoria.get(k) ?? null)
  jest.mocked(AsyncStorage.setItem).mockImplementation(async (k, v) => void memoria.set(k, v))
  jest.mocked(AsyncStorage.removeItem).mockImplementation(async (k) => void memoria.delete(k))
  jest.mocked(AsyncStorage.getAllKeys).mockImplementation(async () => [...memoria.keys()])
  let perfil: Record<string, unknown> | null = null
  medidas = [
    { fecha: '2026-02-01', pesoKg: 80, cinturaCm: 100, brazoCm: 35 },
    { fecha: '2026-02-15', pesoKg: 78, cinturaCm: 97 },
  ]
  fotos = [
    { id: 'f1', fecha: '2026-02-01', pose: 'frente' },
    { id: 'f2', fecha: '2026-03-04', pose: 'frente' },
  ]
  const cuenta = { token: 't1', userId: 1, name: 'Ana', alias: 'ana', roles: ['USER', 'ADMIN'] }
  servidor = {
    '/auth/login': (c: Record<string, unknown>) => (c.password === 'buena' ? cuenta : new Fallo(101)),
    '/auth/renovar': { ...cuenta, token: 't2' },
    '/language/labels/es': {},
    '/language/labels/en': { 'menu.hoy': 'Today' },
    '/perfil/mio': () => perfil,
    '/perfil/save': (c: Record<string, unknown>) => (perfil = { ...perfil, ...c }),
    '/perfil/plan': (c: Record<string, unknown>) => (perfil = { ...perfil, plan: Object.keys(c).length ? c : null }),
    '/semana/mia': SEMANA,
    '/semana/casa': null,
    '/semana/medallas': 0,
    '/semana/protector': () => (servidor['/semana/mia'] = conProtectores(0, true)),
    '/semana/protector/quitar': () => (servidor['/semana/mia'] = conProtectores(1)),
    '/casa/save': () => ((servidor['/semana/casa'] = CASA), CASA),
    '/casa/codigo': { ...CASA, codigo: 'NUEVO234' },
    '/casa/salir': () => ((servidor['/semana/casa'] = null), true),
    '/pausa/save': () => (
      (servidor['/semana/mia'] = { ...SEMANA, pausa: { desde: '2026-03-04', hasta: '2026-03-11' } }),
      {}
    ),
    '/pausa/terminar': () => ((servidor['/semana/mia'] = SEMANA), true),
    '/sesion/save': (c: Record<string, unknown>) => c,
    '/ciclo/dia/all': [],
    '/sesion/all': (c: Record<string, unknown>) => ({
      content: [{ id: `s${String(c.page)}`, dia: '2026-03-02', nombre: 'Cuesta', segundos: 1800, distanciaM: 2400 }],
      page: c.page,
      totalPages: 2,
      totalElements: 2,
    }),
    '/sesion/get/s0': {
      id: 's0',
      dia: '2026-03-02',
      nombre: 'Cuesta',
      segundos: 1800,
      distanciaM: 2400,
      desnivelM: 12,
      pulsoMedio: 118,
      muestras: [
        { s: 5, v: 4, i: 1, p: null },
        { s: 10, v: 5, i: 2, p: null },
      ],
    },
    '/sesion/delete/s0': true,
    '/reloj/estado': { vinculado: false, tema: null, enlace: null, atajoUrl: 'https://atajo', ultimoArranque: null },
    '/reloj/vincular': () => {
      const r = {
        vinculado: true,
        tema: 'mwas-x',
        enlace: 'https://mio',
        atajoUrl: 'https://atajo',
        ultimoArranque: null,
      }
      servidor['/reloj/estado'] = { ...r, enlace: null }
      return r
    },
    '/reloj/desvincular': () => ((servidor['/reloj/estado'] = { vinculado: false }), true),
    '/reloj/empezar': true,
    '/recordatorio/mio': null,
    '/recordatorio/save': (c: Record<string, unknown>) => c,
    '/admin/users/all': {
      list: [
        { id: 1, name: 'Ana', alias: 'ana', active: true },
        { id: 2, name: 'Beto', alias: 'beto', active: true },
      ],
    },
    '/cuerpo/medida/all': () => medidas,
    '/cuerpo/medida/save': (c: Record<string, unknown>) => {
      medidas = [...medidas.filter((m) => m.fecha !== c.fecha), c].sort((x, y) =>
        String(x.fecha).localeCompare(String(y.fecha)),
      )
      if (c.pesoKg && perfil) perfil = { ...perfil, pesoKg: c.pesoKg }
      return c
    },
    '/cuerpo/foto/all': () => fotos,
    '/ayuno/mio': mio,
    '/ayuno/comida/crear': (c: Record<string, unknown>) => {
      const nueva = { id: `c${comidas.length + 1}`, tipo: c.tipo, momento: c.momento ?? new Date().toISOString() }
      comidas = [nueva, ...comidas]
      return nueva
    },
    '/ayuno/comida/delete/c1': () => ((comidas = comidas.filter((x) => x.id !== 'c1')), true),
    /* Un servidor de juguete con las reglas de documentación/ayuno-comidas.md que importan a la pantalla. */
    '/ayuno/comer/empezar': (c: Record<string, unknown> | undefined) => {
      const momento = (c?.momento as string | null) ?? new Date().toISOString()
      if (ayunoAbierto) {
        antes = ayunoAbierto
        ayunosHechos = [{ ...ayunoAbierto, fin: momento }, ...ayunosHechos]
        ayunoAbierto = null
      }
      comidas = [{ id: `c${comidas.length + 1}`, tipo: 'comida', momento, fin: null }, ...comidas]
      return mio()
    },
    '/ayuno/comer/terminar': (c: Record<string, unknown> | undefined) => {
      const fin = (c?.momento as string | null) ?? new Date().toISOString()
      const abierta = comidas.find((x) => !x.fin)
      if (abierta) comidas = comidas.map((x) => (x === abierta ? { ...x, fin, tipo: c?.tipo ?? x.tipo } : x))
      else
        comidas = [
          {
            id: `c${comidas.length + 1}`,
            tipo: 'comida',
            momento: (c?.empezo as string | null) ?? fin,
            fin,
            sinInicio: !c?.empezo,
          },
          ...comidas,
        ]
      ayunoAbierto = {
        id: `a${ayunosHechos.length + 9}`,
        protocolo: '16:8',
        metaHoras: 16,
        inicio: fin,
        fin: null,
        automatico: true,
      }
      return mio()
    },
    '/ayuno/comer/deshacer': () => {
      const abierta = comidas.find((x) => !x.fin)
      comidas = comidas.filter((x) => x !== abierta)
      if (abierta && antes) {
        ayunosHechos = ayunosHechos.filter((x) => x.id !== antes!.id)
        ayunoAbierto = antes
        antes = null
      }
      return mio()
    },
    '/ayuno/comida/pasada': (c: Record<string, unknown>) => {
      comidas = [{ id: `c${comidas.length + 1}`, tipo: 'comida', momento: c.inicio, fin: c.fin }, ...comidas]
      return mio()
    },
    '/ayuno/horario/guardar': (c: Record<string, unknown>) => (horarioAyuno = c),
    '/ayuno/horario/delete': () => ((horarioAyuno = null), true),
    '/ayuno/olvidado': (c: Record<string, unknown>) => {
      const hecho: Record<string, unknown> = { id: `o${ayunosHechos.length}`, ...c }
      ayunosHechos = [...ayunosHechos, hecho].sort((x, y) => String(y.inicio).localeCompare(String(x.inicio)))
      return hecho
    },
    '/ayuno/empezar': (c: Record<string, unknown>) =>
      (ayunoAbierto = {
        id: `a${ayunosHechos.length + 9}`,
        protocolo: c.protocolo,
        metaHoras: c.metaHoras,
        inicio: (c.inicio as string | null) ?? new Date().toISOString(),
        fin: null,
      }),
    '/ayuno/inicio': (c: Record<string, unknown>) => (ayunoAbierto = { ...ayunoAbierto, inicio: c.hora }),
    '/ayuno/terminar': (c: Record<string, unknown>) => {
      const hecho = { ...ayunoAbierto, fin: (c?.hora as string | null) ?? new Date().toISOString() }
      ayunosHechos = [hecho, ...ayunosHechos]
      ayunoAbierto = null
      return hecho
    },
    '/ayuno/descartar': () => ((ayunoAbierto = null), true),
    '/cuenta/exportar': { sesiones: [{ id: 's0' }], fotos: [{ id: 'f1', fecha: '2026-02-01', pose: 'frente' }] },
    '/cuenta/borrar': (c: Record<string, unknown>) => (c.clave === 'buena' ? true : new Fallo(101)),
    '/auth/salir': true,
    '/auth/salir-de-todo': true,
    '/cuerpo/foto/get/f1': { id: 'f1', fecha: '2026-02-01', pose: 'frente', tipo: 'image/jpeg', datos: 'AAAA' },
    '/cuerpo/foto/get/f2': { id: 'f2', fecha: '2026-03-04', pose: 'frente', tipo: 'image/jpeg', datos: 'BBBB' },
    '/cuerpo/foto/delete/f2': () => ((fotos = fotos.filter((f) => f.id !== 'f2')), true),
    '/admin/users/save': {},
    '/admin/users/2/deactivate': {},
    '/admin/language/save': {},
  }
  globalThis.fetch = jest.fn(async (url: string, op: { body: string; headers: Record<string, string> }) => {
    if (!conRed) throw new TypeError('sin red')
    const ruta = url.split('/myworkoutas/v1')[1]
    const cuerpo = JSON.parse(op.body) as Record<string, unknown>
    llamadas.push({ ruta, cuerpo, token: op.headers.Authorization ?? null })
    const guion = ruta.startsWith('/sesion/sensacion/')
      ? {}
      : ruta.startsWith('/cuerpo/medida/delete/')
        ? true
        : servidor[ruta]
    if (guion === undefined) throw new Error(`Falta ${ruta}`)
    const r = typeof guion === 'function' ? (guion as (c: unknown) => unknown)(cuerpo) : guion
    const fallo = r instanceof Fallo ? r : null
    return {
      status: fallo?.http ?? 200,
      json: async () =>
        fallo
          ? { correct: false, message: `Error ${fallo.codigo}`, errorCode: fallo.codigo, object: null }
          : { correct: true, message: 'OK', errorCode: 0, object: r },
    }
  }) as unknown as typeof fetch
})
afterEach(() => {
  delete process.env.EXPO_PUBLIC_CONSEJOS
  olvidarSeccion()
  cleanup()
  jest.useRealTimers()
})

const avanzar = (ms = 100) => act(async () => void (await jest.advanceTimersByTimeAsync(ms)))
const tocar = async (nombre: string | RegExp) => {
  /* Un botón o, dentro de una pantalla, una pestaña: a la persona le da igual. */
  const boton = screen.queryAllByRole('button', { name: nombre })[0]
  fireEvent.press(boton ?? screen.getAllByRole('tab', { name: nombre })[0])
  await avanzar()
}
const pestana = async (nombre: string) => {
  /* La del menú principal, que va al final: «Planes» también es una pestaña dentro de Planes. */
  fireEvent.press(screen.getAllByRole('tab', { name: nombre }).pop()!)
  await avanzar()
}
/** Abre la hoja de filtros, toca cada opción y aplica, como lo haría la persona. */
const filtrar = async (...opciones: string[]) => {
  await tocar(/^Filtros/)
  for (const o of opciones) await tocar(o)
  await tocar(/^Mostrar \d+/)
}
const escribir = (rotulo: string | RegExp, texto: string) => fireEvent.changeText(screen.getByLabelText(rotulo), texto)
const de = (ruta: string) => llamadas.filter((l) => l.ruta === ruta)

const entrar = async () => {
  render(<App />)
  await avanzar()
  escribir('Usuario', 'ana')
  escribir('Clave', 'buena')
  await tocar('Entrar')
}
const conPerfil = async () => {
  await entrar()
  await tocar('Cuéntanos de ti')
  escribir('Año de nacimiento', '1990')
  escribir('Peso (kg)', '70,5')
  escribir('Altura (cm)', '170')
  await tocar('Guardar')
}

it('con la clave mala lo dice; con la buena entra y pide los datos', async () => {
  render(<App />)
  await avanzar()
  escribir('Usuario', 'ana')
  escribir('Clave', 'mala')
  await tocar('Entrar')
  expect(screen.getByText('Error 101')).toBeTruthy()
  escribir('Clave', 'buena')
  await tocar('Entrar')
  expect(screen.getByText('Hola, Ana')).toBeTruthy()
  expect(de('/perfil/mio')[0].token).toBe('Bearer t2')
})

it('llena sus datos, recibe un plan, entrena la sesión y queda en el servidor y en el plan', async () => {
  await conPerfil()
  expect(de('/perfil/save')[0].cuerpo).toMatchObject({ nacimiento: 1990, pesoKg: 70.5, alturaCm: 170 })
  expect(screen.getByText('2 de 3 días esta semana')).toBeTruthy()
  expect(screen.getByText('días de racha')).toBeTruthy()
  await tocar('Seguir este plan')
  expect(de('/perfil/plan')[0].cuerpo).toMatchObject({ id: 'primeros-pasos', nivel: 'principiante', semana: 1 })

  await tocar('Empezar')
  expect(screen.getByText(/^No se pudo conectar/)).toBeTruthy()
  cintaCerca = true
  await tocar('Empezar')
  await avanzar(1000)
  await tocar('Empezar')
  await avanzar(15 * 60_000)
  expect(de('/reloj/empezar').map((l) => l.cuerpo)).toEqual([{ tipo: 'caminar' }])
  fireEvent(screen.getByRole('button', { name: /STOP/ }), 'pressIn')
  await avanzar(6000)
  await tocar('Terminar')
  await avanzar(500)
  expect(screen.getByText('Guardado')).toBeTruthy()
  const [{ cuerpo: subida }] = de('/sesion/save')
  expect(subida).toMatchObject({ manual: false, nombre: expect.stringMatching(/semana 1, sesión 1/) })
  expect(subida.segundos).toBeGreaterThan(800)
  expect(de('/perfil/plan')[1].cuerpo).toMatchObject({ semana: 1, hechas: [{ sesion: 1, dolor: 0 }] })

  await tocar('¿Cómo te sentó?: Dolor')
  expect(de(`/sesion/sensacion/${String(subida.id)}`)[0].cuerpo).toEqual({ sensacion: 'dolor' })
  expect(de('/perfil/plan')[2].cuerpo).toMatchObject({ hechas: [{ sesion: 1, dolor: 5 }] })
  await tocar('Listo')
  expect(screen.getByText(/semana 1, sesión 2/i)).toBeTruthy()
})

it('filtra los planes por objetivo, nivel y tipo, y dice cuánto corre', async () => {
  await conPerfil()
  await pestana('Planes')
  expect(screen.queryByRole('button', { name: 'Primeros pasos: Recomendado' })).toBeNull()
  await filtrar('Objetivo: Bajar de peso', 'Nivel: Principiante')
  expect(screen.getByRole('button', { name: 'Primeros pasos: Recomendado' })).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Filtros, 2 puestos' })).toBeTruthy()
  await filtrar('Objetivo: 10 km')
  expect(screen.queryByRole('button', { name: /^(10 km|Media maratón): Recomendado/ })).toBeNull()
  expect(screen.getByText(/entrenador/)).toBeTruthy()
  /* La ✕ de una pastilla quita solo ese filtro. */
  await tocar('Quitar filtro 10 km')
  await tocar('Quitar filtro Principiante')
  expect(screen.getByRole('button', { name: 'Filtros' })).toBeTruthy()
  await filtrar('Tipo: Correr')
  expect(screen.getByText('De cero a 5 km')).toBeTruthy()
  expect(screen.queryByText('Primeros pasos')).toBeNull()
  expect(screen.queryByRole('button', { name: 'Correr: Trote fácil' })).toBeNull()

  await pestana('Perfil')
  await tocar(/^Mis datos/)
  expect(screen.queryByRole('button', { name: 'Guardar' })).toBeNull()
  await tocar(/^Tus días y tu ritmo/)
  expect(screen.queryByText('¿Qué buscas?')).toBeNull()
  await tocar('¿Ya corres algo?: Sí')
  await tocar('¿Cuánto corres hoy?: 5 km o más')
  expect(screen.getByText(/menor que tu ritmo/)).toBeTruthy()
  await tocar('Subir tu tiempo en 5 km')
  await tocar('Guardar')
  expect(de('/perfil/save')[1].cuerpo).toMatchObject({
    entreno: { corre: true, ritmoTrotar: 8, ritmo5k: 8.33 },
  })
})

it('las preguntas de salud son opcionales; abiertas, una alarma frena el plan', async () => {
  process.env.EXPO_PUBLIC_CONSEJOS = 'si'
  await entrar()
  await tocar('Cuéntanos de ti')
  escribir('Año de nacimiento', '1996')
  escribir('Peso (kg)', '115')
  escribir('Altura (cm)', '176')
  await tocar('Guardar')
  expect(de('/perfil/save')[0].cuerpo).toMatchObject({
    entreno: { cribado: { pecho: false, activo: false } },
  })
  await pestana('Perfil')
  await tocar(/^Mis datos/)
  await tocar('Responder preguntas de salud')
  await tocar(`Sí: ${CRIBADO[0].texto}`)
  expect(screen.getByText(/Consulta antes de empezar/)).toBeTruthy()
})

it('la cinta de prueba no sube, no cuenta y no despierta al reloj', async () => {
  await conPerfil()
  await tocar(/^Opciones de conexión/)
  await tocar('Probar sin cinta')
  await avanzar(1000)
  await tocar('Entreno libre')
  await tocar('Empezar entreno libre')
  await tocar('Empezar')
  await avanzar(20000)
  fireEvent(screen.getByRole('button', { name: /STOP/ }), 'pressIn')
  await avanzar(6000)
  await tocar('Terminar')
  await avanzar(500)
  expect(screen.getByText('Guardado en este dispositivo')).toBeTruthy()
  expect([...de('/sesion/save'), ...de('/reloj/empezar')]).toEqual([])
})

it('sin conexión entrena igual y lo apuntado sube solo al volver', async () => {
  await conPerfil()
  await pestana('Perfil')
  await tocar('Historial')
  expect(screen.getByText(/Cuesta/)).toBeTruthy()
  conRed = false
  await tocar('Apuntar a mano')
  await tocar('¿Cuándo?: Ayer')
  await tocar('Subir tiempo')
  await tocar('Guardar')
  await avanzar(500)
  expect(screen.getByText('Solo en este dispositivo')).toBeTruthy()
  expect(de('/sesion/save')).toHaveLength(0)
  await pestana('Hoy')
  expect(screen.getByText(/Sin conexión con la casa/)).toBeTruthy()
  conRed = true
  await avanzar(61000)
  expect(de('/sesion/save')[0].cuerpo).toMatchObject({ manual: true, segundos: 2100 })
  expect(screen.queryByText(/Sin conexión con la casa/)).toBeNull()
  const subida = llamadas.findIndex((l) => l.ruta === '/sesion/save')
  expect(llamadas.slice(subida).some((l) => l.ruta === '/semana/mia')).toBe(true)
})

it('historial: ver más, abrir y borrar con confirmación', async () => {
  await conPerfil()
  await pestana('Perfil')
  await tocar('Logros')
  expect(screen.getByText('Kilómetros')).toBeTruthy()
  expect(screen.getByLabelText('1 entrenos')).toBeTruthy()
  await tocar('Volver a Perfil')
  const antes = de('/sesion/all').length
  await tocar('Historial')
  await tocar('Ver más')
  expect(
    de('/sesion/all')
      .slice(antes)
      .map((l) => l.cuerpo.page),
  ).toEqual([0, 1])
  await tocar(/^2 .*Cuesta/)
  expect(screen.getByLabelText('Pulso medio: 118')).toBeTruthy()
  await tocar('Borrar este entreno')
  expect(de('/sesion/delete/s0')).toHaveLength(0)
  await tocar('Sí, borrarlo')
  expect(de('/sesion/delete/s0')).toHaveLength(1)
})

it('amigos: crea el grupo, ve la tabla, invita, cambia el código y sale', async () => {
  await conPerfil()
  await pestana('Amigos')
  expect(screen.getByText(/Entrenar en compañía es opcional/)).toBeTruthy()
  await tocar(/^Crear un grupo/)
  escribir('Nombre del grupo', 'La casa')
  await tocar('Crear')
  await avanzar()
  expect(screen.getByText('Juntos: 5 de 5 días. Logrado.')).toBeTruthy()
  expect(screen.getByText('En pausa')).toBeTruthy()
  expect(screen.getByText(/Racha en equipo: 2 semanas/)).toBeTruthy()
  expect(screen.getByText(/Racha: 4 días/)).toBeTruthy()
  await tocar('¿Cómo se cuentan los puntos?')
  expect(screen.getByText(/contra su propia meta/)).toBeTruthy()
  await tocar('Invitar')
  expect(screen.getByText('ABCD2345')).toBeTruthy()
  await tocar('Cambiar el código')
  expect(screen.getByText('NUEVO234')).toBeTruthy()
  await tocar('Salir del grupo')
  expect(screen.getByText(/Dejarás de ver la tabla/)).toBeTruthy()
  await tocar('Sí, salir del grupo')
  await avanzar()
  expect(screen.getByText('Tengo un código')).toBeTruthy()
})

it('planes: filtra, abre, cambia de semana, lo sigue y lo deja', async () => {
  await conPerfil()
  await pestana('Planes')
  await filtrar('Tipo: Correr')
  expect(screen.queryByText('Primeros pasos')).toBeNull()
  await filtrar('Tipo: Caminar')
  await tocar(/^Primeros pasos/)
  /* Al volver, los filtros siguen puestos. */
  await tocar('Volver a Planes')
  expect(screen.getByRole('button', { name: 'Quitar filtro Caminar' })).toBeTruthy()
  await tocar(/^Primeros pasos/)
  await tocar('Semana: 3')
  await tocar('Seguir este plan')
  expect(de('/perfil/plan')).toHaveLength(1)
  await pestana('Planes')
  expect(screen.getByText('Sesión 1 de 3')).toBeTruthy()
  expect(screen.getByText('Primeros pasos · semana 1 de 12')).toBeTruthy()
  expect(screen.getByRole('button', { name: /Empezar sesión 1/ })).toBeTruthy()
  expect(screen.queryByRole('button', { name: /^Primeros pasos/ })).toBeNull()
  await tocar('Ver el plan completo')
  await tocar('Qué esperar')
  expect(screen.queryByText('En qué se basa')).toBeNull()
  await tocar('Dejar este plan')
  expect(screen.getByText(/pierdes la semana/)).toBeTruthy()
  await tocar('Sí, dejar el plan')
  expect(de('/perfil/plan')[1].cuerpo).toEqual({})
})

it('sesión del plan: la abre, la ajusta para hoy, edita la cuesta de un tramo, la guarda y vuelve al original', async () => {
  await conPerfil()
  await pestana('Planes')
  await tocar(/^Primeros pasos/)
  await tocar('Seguir este plan')
  await tocar('Ver y ajustar la sesión')
  expect(screen.getByText('Semana 1 · sesión 1')).toBeTruthy()
  expect(screen.getByLabelText('Velocidad e inclinación de cada tramo')).toBeTruthy()

  await tocar('Cansado')
  const hoy = de('/perfil/plan').at(-1)?.cuerpo as { retoques: { hoy: { k: string } } }
  expect(hoy.retoques.hoy.k).toBe('cansado')
  expect(screen.getByText(/10 % más suave/)).toBeTruthy()

  await tocar('Editar tramos')
  await tocar(/^Calentar:/)
  await tocar('Subir inclinación')
  await tocar('Subir inclinación')
  expect(screen.getByRole('button', { name: 'Empezar' })).toBeTruthy()
  await tocar('Guardar mis cambios')
  const editado = de('/perfil/plan').at(-1)?.cuerpo as { retoques: { e: Record<string, unknown[]> } }
  expect(editado.retoques.e['1-1']).toEqual([{ p: '0', i: 1 }])
  expect(screen.getByText('Tu versión de esta sesión · 1 cambios')).toBeTruthy()

  await tocar('Volver al original')
  const original = de('/perfil/plan').at(-1)?.cuerpo as { retoques: { e: Record<string, unknown[]> } }
  expect(original.retoques.e).toEqual({})

  /* Desde Hoy también se abre. */
  await pestana('Hoy')
  expect(screen.getByText('Ajustada para hoy: más suave')).toBeTruthy()
  await tocar('Ver la sesión y ajustarla')
  await tocar('Normal')
  expect((de('/perfil/plan').at(-1)?.cuerpo as { retoques: object }).retoques).toEqual({ e: {} })
})

it('importa un entreno de otra app, lo lista y lo quita', async () => {
  const campo: Record<string, unknown> = {
    click() {
      ;(this.onchange as () => void)()
    },
    files: [
      { name: 'mi_cuesta.xml', text: async () => '<rows><row duration="600" speed="5" inclination="4"/></rows>' },
    ],
  }
  Object.assign(document, { createElement: () => campo })
  await conPerfil()
  await pestana('Planes')
  await tocar('Sueltos')
  await tocar('Importar de Zwift o QZ')
  expect(screen.getByText('mi cuesta')).toBeTruthy()
  campo.files = [{ name: 'foto.xml', text: async () => '<otro/>' }]
  await tocar('Importar de Zwift o QZ')
  expect(screen.getByText(/No reconocemos ese archivo/)).toBeTruthy()
  campo.files = []
  await tocar('Importar de Zwift o QZ')
  await tocar('Quitar mi cuesta')
  expect(screen.queryByText('mi cuesta')).toBeNull()
})

it('perfil: pausa, recordatorio, límites, idioma y cambio de persona', async () => {
  await conPerfil()
  await pestana('Perfil')
  await tocar('Pausar mi racha')
  await tocar(/Lesión/)
  await tocar('Pausar')
  expect(de('/pausa/save')[0].cuerpo).toMatchObject({ motivo: 'lesion' })
  await avanzar()
  await tocar('Terminar la pausa')
  await avanzar()
  expect(screen.getByRole('button', { name: 'Pausar' })).toBeTruthy()
  await tocar(/Volver a Perfil/)

  await tocar('Recordatorio')
  await tocar('Días: M')
  await tocar('Hora: 5 min después')
  await tocar('Guardar')
  expect(de('/recordatorio/save')[0].cuerpo).toMatchObject({ dias: [1, 2, 3, 5], hora: '19:35' })
  await tocar(/Volver a Perfil/)

  await tocar(/^Cinta y límites/)
  await tocar('Subir velocidad máxima')
  expect(de('/perfil/save')[1].cuerpo).toMatchObject({ velMax: 9 })
  await tocar('FitShow')
  await tocar(/Volver a Perfil/)
  await tocar('Idioma: Español')
  expect(screen.getByRole('tab', { name: 'Today' })).toBeTruthy()
  await tocar('Cambiar de persona')
  expect(screen.getByText('¿Quién entrena?')).toBeTruthy()
  await tocar('Ana')
  await pestana('Perfil')
  await tocar('Cerrar sesión')
  expect(screen.getByLabelText('Usuario')).toBeTruthy()
})

it('reloj: vincula, copia enlaces de inicio y fin, prueba en vivo y la variante avanzada', async () => {
  await conPerfil()
  await pestana('Perfil')
  await tocar('Mi reloj y mis avisos')
  expect(screen.getAllByText(/Crea tus enlaces arriba/)).toHaveLength(2)
  await tocar('Vincular mi reloj')
  expect(screen.getByText('https://mio/inicio')).toBeTruthy()
  expect(screen.getByText('https://mio/fin')).toBeTruthy()
  await tocar('Copiar enlace de INICIO')
  expect(screen.getByText(/Aún no llega ningún aviso/)).toBeTruthy()

  await tocar('Probar con mi reloj')
  expect(screen.getByText(/Esperando a tu reloj/)).toBeTruthy()
  servidor['/reloj/estado'] = {
    vinculado: true,
    tema: 'mwas-x',
    ultimoArranque: '2026-03-04T10:00:00Z',
    ultimoFin: null,
  }
  await avanzar(3100)
  await avanzar(100)
  expect(screen.getByText(/termínalo en el reloj/)).toBeTruthy()
  servidor['/reloj/estado'] = {
    vinculado: true,
    tema: 'mwas-x',
    atajoUrl: 'https://atajo',
    ultimoArranque: '2026-03-04T10:00:00Z',
    ultimoFin: '2026-03-04T10:20:00Z',
  }
  await avanzar(3100)
  await avanzar(100)
  expect(screen.getByText(/¡Funciona!/)).toBeTruthy()
  expect(screen.getByText(/Tu reloj ya avisó/)).toBeTruthy()

  await tocar('Probar con mi reloj')
  await avanzar(200_000)
  expect(screen.getByText(/No llegó el aviso/)).toBeTruthy()

  await tocar('Avanzado: que la tablet arranque el reloj')
  await tocar('Probar ahora')
  await avanzar(61000)
  expect(screen.getByText(/el reloj no contestó/)).toBeTruthy()
  servidor['/reloj/empezar'] = false
  await tocar('Probar ahora')
  expect(screen.getByText(/El aviso no salió/)).toBeTruthy()

  await pestana('Hoy')
  await pestana('Perfil')
  await tocar('Mi reloj y mis avisos')
  expect(screen.getByText(/solo se ven al crearlos/)).toBeTruthy()
  await tocar('Crear enlaces nuevos')
  expect(screen.getByText(/Los enlaces viejos dejan de funcionar/)).toBeTruthy()
  await tocar('Cancelar')
  await tocar('Crear enlaces nuevos')
  await tocar('Sí, crear enlaces nuevos')
  expect(screen.getByText('https://mio/fin')).toBeTruthy()
  await tocar('Desvincular')
  await tocar('Sí, desvincular')
  expect(screen.getByText('Vincular mi reloj')).toBeTruthy()
})

it('administra cuentas y textos', async () => {
  await entrar()
  await pestana('Perfil')
  await tocar('Administrar')
  await tocar(/^Beto/)
  expect(de('/admin/users/2/deactivate')).toHaveLength(1)
  escribir('Nombre', 'Cami')
  escribir('Usuario', 'Cami')
  escribir(/^Clave \(10/, 'clave-larga-1')
  await tocar('Crear cuenta')
  expect(de('/admin/users/save')[0].cuerpo).toMatchObject({ alias: 'cami', email: 'cami@myworkoutas.local' })
  escribir('Clave del texto', 'menu.hoy')
  escribir('Texto', 'Now')
  await tocar('Guardar texto')
  expect(de('/admin/language/save')[0].cuerpo).toEqual({ clave: 'menu.hoy', idioma: 'en', texto: 'Now' })
})

it('si la sesión vence pide solo la clave, y deja entrenar sin ella', async () => {
  await conPerfil()
  servidor['/semana/mia'] = new Fallo(401, 401)
  await pestana('Planes')
  await pestana('Hoy')
  expect(screen.getByLabelText('Usuario').props.value).toBe('ana')
  await tocar('Entrenar sin cuenta')
  expect(screen.getByRole('tab', { name: 'Hoy' })).toBeTruthy()
})

const correrReal = async () => {
  cintaCerca = true
  await tocar(/^Opciones de conexión/)
  await tocar('Conectar cinta')
  await avanzar(1000)
  await tocar('Entreno libre')
  await tocar('Empezar entreno libre')
  await tocar('Empezar')
}

it('si la página se cierra a mitad del entreno, al volver queda en el historial y sube una vez', async () => {
  await conPerfil()
  await correrReal()
  await avanzar(5 * 60_000)
  screen.unmount()
  await avanzar()
  render(<App />)
  await avanzar(1000)
  expect(de('/sesion/save')).toHaveLength(0)
  await avanzar(66_000)
  expect(de('/sesion/save')).toHaveLength(1)
  expect(de('/sesion/save')[0].cuerpo.segundos).toBeGreaterThan(260)
  await avanzar(120_000)
  expect(de('/sesion/save')).toHaveLength(1)
})

it('sin datos llenos el entreno espera, y sube al completarlos', async () => {
  await entrar()
  servidor['/sesion/save'] = new Fallo(102)
  await correrReal()
  await avanzar(60_000)
  fireEvent(screen.getByRole('button', { name: /STOP/ }), 'pressIn')
  await avanzar(6000)
  await tocar('Terminar')
  await avanzar(500)
  expect(screen.getByText('Guardado en este dispositivo')).toBeTruthy()
  servidor['/sesion/save'] = (c: Record<string, unknown>) => c
  await tocar('Listo')
  await avanzar(61_000)
  expect(de('/sesion/save').length).toBeGreaterThan(1)
  expect(screen.queryByText(/Entrenos por subir/)).toBeNull()
})

it('un guardado lento de una persona no aparece en la pantalla de otra', async () => {
  await conPerfil()
  await pestana('Perfil')
  await tocar(/^Cinta y límites/)
  let fallar: () => void = () => undefined
  const normal = globalThis.fetch
  globalThis.fetch = jest.fn((url: string, op: never) =>
    url.endsWith('/perfil/save')
      ? new Promise((_, no) => (fallar = () => no(new TypeError('sin red'))))
      : (normal as unknown as (u: string, o: never) => unknown)(url, op),
  ) as unknown as typeof fetch
  await tocar('Subir velocidad máxima')
  await tocar(/Volver a Perfil/)
  await tocar('Cambiar de persona')
  await tocar('Otra persona')
  servidor['/auth/login'] = { token: 'b1', userId: 2, name: 'Beto', alias: 'beto', roles: ['USER'] }
  servidor['/auth/renovar'] = { token: 'b2', userId: 2, name: 'Beto', alias: 'beto', roles: ['USER'] }
  servidor['/perfil/mio'] = null
  escribir('Usuario', 'beto')
  escribir('Clave', 'buena')
  await tocar('Entrar')
  await act(async () => fallar())
  await avanzar()
  await pestana('Hoy')
  expect(screen.getByText('Hola, Beto')).toBeTruthy()
})

it('un token caducado se renueva solo, sin pedir la clave', async () => {
  await conPerfil()
  let veces = 0
  servidor['/semana/mia'] = () => (veces++ === 0 ? new Fallo(401, 401) : SEMANA)
  await pestana('Planes')
  await pestana('Hoy')
  await avanzar()
  expect(screen.getByText('2 de 3 días esta semana')).toBeTruthy()
  expect(veces).toBe(2)
})

it('si la banda anda sin entreno abierto, el STOP está en Hoy', async () => {
  await conPerfil()
  await correrReal()
  fireEvent(screen.getByRole('button', { name: /STOP/ }), 'pressIn')
  await avanzar(6000)
  await tocar('Volver')
  expect(screen.queryByRole('button', { name: /STOP/ })).toBeNull()
  await act(async () => void mockSimulada?.arrancarDesdeLaMaquina())
  await avanzar(6000)
  fireEvent(screen.getByRole('button', { name: /STOP/ }), 'pressIn')
  await avanzar(6000)
  expect(screen.getByText(/conectada/)).toBeTruthy()
})

it('mi cuerpo: ve cuánto bajó, anota peso y medidas, cambia unidades, pone meta, ve fotos y borra', async () => {
  process.env.EXPO_PUBLIC_CONSEJOS = 'si'
  await conPerfil()
  await pestana('Cuerpo')
  expect(screen.getByText(/Has bajado 2.0 kg/)).toBeTruthy()
  expect(screen.getByText('−2.0 kg')).toBeTruthy()
  await tocar('Anotar peso y medidas')
  expect(screen.getByText(/pésate en ayunas/)).toBeTruthy()
  escribir('Peso (kg)', '77,4')
  await tocar('Añadir medidas con cinta métrica')
  escribir('Cintura (cm)', '95')
  await tocar('Guardar')
  const nueva = de('/cuerpo/medida/save')[0].cuerpo
  expect(nueva).toMatchObject({ pesoKg: 77.4, cinturaCm: 95, pechoCm: null })
  expect(screen.getByText(/Has bajado 2.6 kg/)).toBeTruthy()
  expect(screen.getByText(/Cintura entre estatura: 0.56/)).toBeTruthy()

  await tocar(/^Mi meta de peso/)
  escribir('Nueva meta (kg)', '72')
  fireEvent.press(screen.getAllByRole('button', { name: 'Guardar' }).pop()!)
  await avanzar()
  expect(de('/perfil/save').pop()?.cuerpo).toMatchObject({ entreno: { metaPesoKg: 72 } })
  expect(screen.getByText(/Te faltan 5.4 kg/)).toBeTruthy()

  await tocar(/^Unidades/)
  await tocar('lb · in')
  await tocar('Anotar peso y medidas')
  expect(screen.getByLabelText('Peso (lb)')).toBeTruthy()
  escribir('Peso (lb)', '170')
  await tocar('Guardar')
  expect(Number(de('/cuerpo/medida/save')[1].cuerpo.pesoKg)).toBeCloseTo(77.11, 1)
  await tocar('kg · cm')

  await tocar('Antes y después')
  await tocar(/Ver mis fotos/)
  await avanzar(300)
  expect(de('/cuerpo/foto/get/f1')).toHaveLength(1)
  expect(screen.getByLabelText(/Después/)).toBeTruthy()
  await tocar('Lado')
  expect(screen.getAllByText('Sin foto')).toHaveLength(2)

  await tocar('Registro')
  /* Se quita al instante, pero durante 5 s se puede deshacer y el servidor no se entera. */
  await tocar(/^Borrar el 15.*feb/)
  expect(screen.queryByRole('button', { name: /^Borrar el 15.*feb/ })).toBeNull()
  await tocar('Deshacer')
  await avanzar(6000)
  expect(llamadas.filter((l) => l.ruta === '/cuerpo/medida/delete/2026-02-15')).toHaveLength(0)
  await tocar(/^Borrar el 15.*feb/)
  await avanzar(6000)
  expect(llamadas.filter((l) => l.ruta === '/cuerpo/medida/delete/2026-02-15')).toHaveLength(1)
})

it('rutina en casa: cuenta, habla, salta, termina y queda como entreno a mano', async () => {
  await conPerfil()
  await tocar('Ver planes y rutinas')
  await tocar('En casa')
  await tocar(/Tabata suave sin saltos/)
  expect(screen.getByText('Marcha en el sitio')).toBeTruthy()
  await tocar('Empezar')
  await avanzar(46_000)
  expect(screen.getByText('Círculos de brazos')).toBeTruthy()
  await tocar('Saltar')
  await avanzar(500)
  expect(screen.getByText('Círculos de cadera')).toBeTruthy()
  await tocar('Pausa')
  await avanzar(5000)
  await tocar('Seguir')
  await avanzar(20 * 60_000)
  expect(screen.getByText(/hiciste la rutina/)).toBeTruthy()
  expect(de('/sesion/save')).toEqual([])
  await tocar('Sí, completa')
  expect(screen.getByText(/Lo hiciste/)).toBeTruthy()
  await avanzar(500)
  const guardado = de('/sesion/save')[0].cuerpo
  expect(guardado).toMatchObject({ nombre: 'Tabata suave sin saltos', manual: true, distanciaM: 0 })
  /* Kcal activas: se descuenta el reposo. */
  expect(Number(guardado.kcal)).toBeGreaterThan(25)
  await tocar('Listo')
  expect(screen.getByText('Sin cinta: en casa')).toBeTruthy()
})

it('mi ciclo: solo con sexo F o X; anotar, ver lo suave en Hoy y borrar con deshacer', async () => {
  let dias: Record<string, unknown>[] = []
  servidor['/ciclo/dia/all'] = () => dias
  servidor['/ciclo/dia/save'] = (c: Record<string, unknown>) => (
    (dias = [...dias.filter((x) => x.fecha !== c.fecha), c]),
    c
  )
  const hoy = aFecha()
  servidor[`/ciclo/dia/delete/${hoy}`] = () => ((dias = []), true)
  await entrar()
  await tocar('Cuéntanos de ti')
  escribir('Año de nacimiento', '2000')
  escribir('Peso (kg)', '70')
  escribir('Altura (cm)', '160')
  await tocar('Femenino')
  await tocar('Guardar')
  await pestana('Cuerpo')
  await tocar('Mi ciclo')
  await tocar('Media')
  await tocar('Cólicos')
  await tocar('Baja')
  await tocar('Guardar hoy')
  expect(de('/ciclo/dia/save')[0].cuerpo).toMatchObject({ regla: 2, sintomas: ['colicos'], energia: 2 })
  expect(screen.getByText(/Día 1 de tu ciclo/)).toBeTruthy()
  await pestana('Hoy')
  expect(screen.getByText(/Hoy anotaste cólicos/)).toBeTruthy()
  await tocar('Sí, hoy descanso')
  expect(screen.queryByText(/Hoy anotaste cólicos/)).toBeNull()
  await pestana('Cuerpo')
  await tocar('Mi ciclo')
  expect(screen.getByText(/Media · Cólicos/)).toBeTruthy()
  await tocar(/^Borrar el/)
  expect(de(`/ciclo/dia/delete/${hoy}`)).toHaveLength(0)
  await avanzar(6000)
  expect(de(`/ciclo/dia/delete/${hoy}`)).toHaveLength(1)
})

it('mi ciclo no aparece para quien marcó masculino', async () => {
  await entrar()
  await tocar('Cuéntanos de ti')
  escribir('Año de nacimiento', '1996')
  escribir('Peso (kg)', '90')
  escribir('Altura (cm)', '176')
  await tocar('Masculino')
  await tocar('Guardar')
  await pestana('Cuerpo')
  expect(screen.queryByText('Mi ciclo')).toBeNull()
})

it('mis metas: hay unas de partida, se ven como anillos en Hoy y se cambian desde ahí', async () => {
  await conPerfil()
  expect(screen.getByText('Tus anillos: 1 de 3')).toBeTruthy()
  expect(screen.getByText('10 / 20 min')).toBeTruthy()
  expect(screen.getByText('2.000 / 2.000')).toBeTruthy()
  await tocar('Editar mis metas')
  expect(screen.getByText(/Estas son para empezar/)).toBeTruthy()
  await tocar('Subir minutos de entreno')
  /* Al tocar una, las demás se quedan como suyas. */
  expect(de('/perfil/save').at(-1)?.cuerpo).toHaveProperty('entreno.metas', {
    minutosDia: 25,
    kcalDia: 100,
    pasosDia: 2000,
  })
  expect(screen.queryByText(/Estas son para empezar/)).toBeNull()
  await tocar('Tus anillos: Pasos')
  await tocar('Tus anillos: Calorías')
  expect(de('/perfil/save').at(-1)?.cuerpo).toHaveProperty('entreno.metas', { minutosDia: 25 })
  /* La última no se puede quitar. */
  const antes = de('/perfil/save').length
  await tocar('Tus anillos: Minutos de entreno')
  expect(de('/perfil/save')).toHaveLength(antes)
  await tocar('Tus anillos: Distancia')
  expect(de('/perfil/save').at(-1)?.cuerpo).toHaveProperty('entreno.metas', { minutosDia: 25, kmDia: 3 })
  for (let n = 0; n < 8; n++) await tocar('Subir minutos de entreno')
  expect(screen.getByText(/mucho más de lo habitual/)).toBeTruthy()
  await tocar('Subir días de entreno')
  expect(de('/perfil/save').at(-1)?.cuerpo).toMatchObject({ diasSemana: 4 })
})

it('anillos cerrados: lo dice, y en un día sin caminadora no pide pasos', async () => {
  servidor['/semana/mia'] = {
    ...SEMANA,
    rachaDias: {
      ...SEMANA.rachaDias,
      hoyHecho: true,
      actividad: { '2026-03-04': { minutos: 30, kcal: 140, pasos: 0, km: 0, parte: 100 } },
    },
  }
  await conPerfil()
  expect(screen.getByText('¡Cerraste tus anillos!')).toBeTruthy()
  expect(screen.queryByText(/2\.000/)).toBeNull()
})

it('avisos: de fábrica solo vibra; con voz encendida sí habla', async () => {
  await conPerfil()
  await pestana('Perfil')
  await tocar(/^Cinta y límites/)
  expect(screen.getByRole('button', { name: /Solo vibra$/, selected: true })).toBeTruthy()
  await tocar(/^¿No suena tu música/)
  expect(screen.getByText(/conectada como audio o parlante/)).toBeTruthy()
  await tocar(/Voz y pitidos$/)
  expect(screen.getByRole('button', { name: /Voz y pitidos$/, selected: true })).toBeTruthy()
})

it('rutina corta: si sale antes del minuto no guarda nada', async () => {
  await conPerfil()
  await pestana('Planes')
  await tocar('En casa')
  await tocar(/Movilidad y estiramiento/)
  await tocar('Empezar')
  await avanzar(10_000)
  await tocar('Terminar y guardar')
  expect(screen.getByText(/Muy corto/)).toBeTruthy()
  expect(de('/sesion/save')).toEqual([])
})

it('rutina sin confirmar: si dice que no la hizo, no se guarda; una parte cuenta la mitad', async () => {
  await conPerfil()
  await pestana('Planes')
  await tocar('En casa')
  await tocar(/Movilidad y estiramiento/)
  await tocar('Empezar')
  await avanzar(4 * 60_000)
  await tocar('Terminar y guardar')
  await tocar('No la hice')
  expect(screen.getByText(/no la guardo/)).toBeTruthy()
  expect(de('/sesion/save')).toEqual([])
  await tocar('Listo')
  await tocar(/Movilidad y estiramiento/)
  await tocar('Empezar')
  await avanzar(4 * 60_000)
  await tocar('Terminar y guardar')
  await tocar('Hice una parte')
  await avanzar(500)
  expect(Number(de('/sesion/save')[0].cuerpo.segundos)).toBe(120)
})

it('entreno libre con meta de pasos: cuenta los pasos y avisa al cumplir', async () => {
  await conPerfil()
  cintaCerca = true
  await tocar(/^Opciones de conexión/)
  await tocar('Conectar cinta')
  await avanzar(1000)
  await tocar('Entreno libre')
  await tocar('¿Con qué meta?: Pasos')
  await tocar('2.000 pasos')
  await tocar('Empezar entreno libre')
  await tocar('Empezar')
  expect(screen.getByText(/Meta: 2.000 pasos/)).toBeTruthy()
  await avanzar(30 * 60_000)
  expect(screen.getByText(/Meta cumplida/)).toBeTruthy()
  expect(screen.getAllByText('Pasos')[0]).toBeTruthy()
  /* Simula 30 min de cinta segundo a segundo: en un equipo cargado pasa de 2,5 min. */
}, 400_000)

it('con el reloj vinculado, empezar y terminar en el reloj mueve la cinta sola', async () => {
  servidor['/reloj/estado'] = { vinculado: true, ultimoArranque: null, ultimoFin: null }
  await conPerfil()
  cintaCerca = true
  await tocar(/^Opciones de conexión/)
  await tocar('Conectar cinta')
  await avanzar(4000)
  expect(screen.getByText(/empezar "Caminata en interior" en tu reloj/)).toBeTruthy()
  servidor['/reloj/estado'] = { vinculado: true, ultimoArranque: '2026-03-04T10:00:00Z', ultimoFin: null }
  await avanzar(3500)
  expect(screen.getByRole('button', { name: /STOP/ })).toBeTruthy()
  await avanzar(5 * 60_000)
  expect(de('/reloj/empezar')).toEqual([])
  servidor['/reloj/estado'] = {
    vinculado: true,
    ultimoArranque: '2026-03-04T10:00:00Z',
    ultimoFin: '2026-03-04T10:05:00Z',
  }
  await avanzar(12_000)
  expect(screen.queryByRole('button', { name: /STOP/ })).toBeNull()
  await avanzar(500)
  expect(de('/sesion/save')).toHaveLength(1)
})

it('series con niveles: elige nivel, entrena, cuenta la sensación y sugiere el siguiente', async () => {
  await conPerfil()
  cintaCerca = true
  await pestana('Planes')
  await tocar('Series')
  expect(screen.getByText('Series con niveles')).toBeTruthy()
  await tocar('Cuestas, nivel 1')
  expect(screen.getByText(/Pirámide de inclinación/)).toBeTruthy()
  await tocar('Elige el nivel: 3')
  expect(screen.getByText('Cuestas · nivel 3')).toBeTruthy()
  await tocar('Volver a Planes')
  await tocar('Paseo base, nivel 1')
  await tocar('Empezar nivel 1')
  await avanzar(1000)
  await tocar('Empezar')
  await avanzar(20 * 60_000)
  await avanzar(6000)
  await tocar('Terminar')
  await avanzar(500)
  const [{ cuerpo: subida }] = de('/sesion/save')
  expect(subida).toMatchObject({ nombre: 'Paseo base · nivel 1', planRef: 'serie-paseo-n1' })
  await tocar('¿Cómo te sentó?: Muy fácil')
  await tocar('Listo')
  await pestana('Planes')
  await tocar('Paseo base, nivel 1')
  expect(screen.getByText(/una vez más así de cómoda y subes/)).toBeTruthy()
  expect(screen.getByText(/Nivel 1 · completa · Muy fácil/)).toBeTruthy()
})

it('fuerza: filtra el catálogo, elige programa y herramientas, guía las series y solo cuenta lo confirmado', async () => {
  await conPerfil()
  await pestana('Planes')
  await tocar('Fuerza')
  await tocar('Fuerza en casa o en el gimnasio')
  await filtrar('Dónde: En casa', 'Nivel: Principiante')
  expect(screen.queryByText('Fuerza general con barra')).toBeNull()
  await tocar(/^Primeros pasos: cuerpo completo/)
  expect(screen.getByText('¿De dónde sale?')).toBeTruthy()
  await tocar('Empezar este programa')
  await avanzar(500)
  const guardado = de('/perfil/save').at(-1)?.cuerpo as { entreno: { fuerza: { id: string; semana: number } } }
  expect(guardado.entreno.fuerza).toMatchObject({ id: 'primeros-pasos', semana: 1, sesion: 1, hechas: 0 })
  expect(screen.getByText('Lo de hoy')).toBeTruthy()
  await tocar('Empezar')
  expect(screen.getByText(/Ejercicio 1 de/)).toBeTruthy()
  expect(screen.getByText('Cómo se hace')).toBeTruthy()
  for (let i = 0; i < 60 && screen.queryByRole('button', { name: 'Serie hecha' }); i++) {
    fireEvent.press(screen.getByRole('button', { name: 'Serie hecha' }))
    await avanzar()
    const listo = screen.queryByRole('button', { name: /^Ya puedo seguir/ })
    if (listo) fireEvent.press(listo)
    await avanzar()
  }
  expect(screen.getByText(/hiciste la sesión/)).toBeTruthy()
  expect(de('/sesion/save')).toHaveLength(0)
  await tocar('Sí, completa')
  await avanzar(500)
  expect(de('/sesion/save')[0].cuerpo).toMatchObject({ planRef: 'F-primeros-pasos', manual: true })
  expect(de('/perfil/save').at(-1)?.cuerpo).toMatchObject({ entreno: { fuerza: { sesion: 2, hechas: 1 } } })
})

it('fuerza: si sales a mitad de la sesión guiada, al volver sigue donde ibas', async () => {
  await conPerfil()
  await pestana('Planes')
  await tocar('Fuerza')
  await tocar('Fuerza en casa o en el gimnasio')
  await tocar(/^Primeros pasos: cuerpo completo/)
  await tocar('Empezar este programa')
  await avanzar(500)
  await tocar('Empezar')
  fireEvent.press(screen.getByRole('button', { name: 'Serie hecha' }))
  await avanzar()
  expect(screen.getByText(/serie 2 de/)).toBeTruthy()
  await pestana('Hoy')
  await pestana('Planes')
  await tocar('Fuerza')
  await tocar(/Primeros pasos: cuerpo completo/)
  await tocar('Empezar')
  expect(screen.getByText('Seguimos donde ibas: 1 series ya anotadas.')).toBeTruthy()
  expect(screen.getByText(/serie 2 de/)).toBeTruthy()
})

it('preparación física: su propia sección, sin mezclarse con fuerza, y la batería de pruebas', async () => {
  await conPerfil()
  await pestana('Planes')
  await tocar('Fuerza')
  await tocar('Fuerza en casa o en el gimnasio')
  expect(screen.queryByText(/Base de preparación física/)).toBeNull()
  await tocar('Volver a Planes')
  await tocar('Preparación física')
  expect(screen.getByText(/Base de preparación física/)).toBeTruthy()
  expect(screen.getByText(/Rumbo a la prueba física/)).toBeTruthy()
  expect(screen.queryByText(/Primeros pasos: cuerpo completo/)).toBeNull()
  await tocar('Hacer mi primera batería')
  expect(screen.getByRole('button', { name: 'Guardar 0 pruebas' })).toBeTruthy()
  await tocar('La hice: anotar Flexiones seguidas')
  await tocar('Subir resultado')
  await tocar('La hice: anotar Cintura')
  await tocar('Guardar 2 pruebas')
  await avanzar(500)
  const guardado = de('/perfil/save').at(-1)?.cuerpo as { entreno: { pruebas: { v: Record<string, number> }[] } }
  expect(guardado.entreno.pruebas[0].v).toEqual({ flexiones: 11, cintura: 90 })
  expect(screen.getByText(/2 pruebas anotadas/)).toBeTruthy()
  await tocar('Listo')
  expect(screen.getByText('Flexiones seguidas: 11 rep')).toBeTruthy()
  expect(screen.getByText(/Cintura\/altura 0\.53: riesgo aumentado/)).toBeTruthy()
  expect(screen.getByText('Próxima batería en 28 días.')).toBeTruthy()
})

/** El reloj del teléfono: elige la hora exacta, HH:MM. */
const ponerHora = async (rotulo: string, hhmm: string) => {
  fireEvent(screen.getByLabelText(rotulo), 'change', { target: { value: hhmm } })
  await avanzar()
}
const enAyuno = async () => {
  await pestana('Cuerpo')
  await tocar('Ayuno intermitente')
}

it('ayuno: aviso de salud, elige 16:8, empieza a una hora exacta, la corrige, cumple y lo descarta', async () => {
  process.env.EXPO_PUBLIC_CONSEJOS = 'si'
  jest.setSystemTime(new Date('2026-03-04T10:00:00'))
  await conPerfil()
  await enAyuno()
  expect(screen.getByText(/no es para todos/)).toBeTruthy()
  await tocar('Entiendo, continuar')
  await tocar(/^Mi meta/)
  expect(screen.queryByRole('button', { name: 'Protocolo: 20:4' })).toBeNull()
  await tocar('Ver protocolos avanzados')
  await tocar('Protocolo: 20:4')
  expect(screen.getByText(/protocolo avanzado/)).toBeTruthy()
  await tocar('Protocolo: 16:8')
  await tocar('Fue a otra hora')
  await ponerHora('¿A qué hora fue?', '23:59')
  expect(screen.getByText('Esa hora todavía no llega.')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Empezar ayuno', disabled: true })).toBeTruthy()
  await ponerHora('¿A qué hora fue?', '07:52')
  await tocar('Empezar ayuno')
  expect(de('/ayuno/empezar')[0].cuerpo).toMatchObject({ protocolo: '16:8', metaHoras: 16 })
  expect(de('/ayuno/empezar')[0].cuerpo.inicio).toBe(new Date('2026-03-04T07:52:00').toISOString())
  /* Se ve cuándo empezó y cuándo termina. */
  expect(screen.getByText(/^2 h 08 min/)).toBeTruthy()
  expect(screen.getByRole('button', { name: /^Empezó a las 7:52/ })).toBeTruthy()
  expect(screen.getByText('Termina')).toBeTruthy()
  expect(screen.getByLabelText(/toma agua/)).toBeTruthy()

  await tocar(/^Empezó a las 7:52/)
  await tocar('¿A qué hora empezó?: Ayer')
  await ponerHora('¿A qué hora empezó?', '20:10')
  await tocar('¿A qué hora empezó?: 5 min después')
  await tocar('Guardar')
  expect(de('/ayuno/inicio')[0].cuerpo).toEqual({ hora: new Date('2026-03-03T20:15:00').toISOString() })
  await avanzar(3 * 3_600_000)
  expect(screen.getByText('¡Meta cumplida!')).toBeTruthy()
  expect(screen.getByLabelText(/celebra/)).toBeTruthy()
  await tocar(/^En tu cuerpo/)
  expect(screen.getByText(/después de tu primera comida/)).toBeTruthy()
  await tocar(/^Empezó a las/)
  await tocar('Lo empecé por error')
  await tocar('Sí, descartar')
  expect(de('/ayuno/descartar')).toHaveLength(1)
  await tocar('Volver a Cuerpo')
  expect(screen.getByText('Ayuno intermitente')).toBeTruthy()
})

it('ayuno: un botón según el momento; comer, terminar, deshacer, y Hoy cambia con él', async () => {
  jest.setSystemTime(new Date('2026-03-04T12:00:00'))
  ayunoAbierto = {
    id: 'a1',
    protocolo: '16:8',
    metaHoras: 16,
    inicio: new Date(Date.now() - 15.5 * 3_600_000).toISOString(),
    fin: null,
  }
  await conPerfil()
  await pestana('Hoy')
  expect(screen.getByText('Ayunando')).toBeTruthy()
  expect(screen.getByText('15 h 30 min')).toBeTruthy()
  expect(screen.getByText(/8:30.*→.*12:30/)).toBeTruthy()
  expect(screen.getByLabelText(/te anima/)).toBeTruthy()
  await tocar('Voy a comer')
  expect(de('/ayuno/comer/empezar')).toHaveLength(1)
  expect(screen.getByText('Comiendo')).toBeTruthy()
  expect(screen.getByLabelText(/come una manzana/)).toBeTruthy()

  await tocar('Ayuno intermitente')
  expect(screen.getByText('Se cierra sola')).toBeTruthy()
  await tocar('No comí, fue un error')
  expect(de('/ayuno/comer/deshacer')).toHaveLength(1)
  expect(screen.getByText('Todo quedó como antes.')).toBeTruthy()
  expect(screen.getByText('15 h 30 min')).toBeTruthy()

  await tocar('Voy a comer')
  await avanzar(40 * 60_000)
  expect(screen.getByText('40 min')).toBeTruthy()
  await tocar('Terminé de comer')
  expect(de('/ayuno/comer/terminar')).toHaveLength(1)
  expect(screen.getByText(/tu ayuno ya cuenta/)).toBeTruthy()
  await tocar(/^Comidas de hoy/)
  expect(screen.getByText(/· 40 min$/)).toBeTruthy()
  await tocar('Tomé algo sin calorías')
  expect(de('/ayuno/comida/crear')[0].cuerpo).toMatchObject({ tipo: 'sin_calorias' })
  await tocar(/^En tu cuerpo/)
  expect(screen.getByText(/Si vuelves a comer antes de las/)).toBeTruthy()
})

it('ayuno: en la ventana de comida Chadacami come, y de noche duerme', async () => {
  jest.setSystemTime(new Date('2026-03-04T13:00:00'))
  const hace = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString()
  ayunosHechos = [{ id: 'h1', protocolo: '16:8', metaHoras: 16, inicio: hace(17), fin: hace(1) }]
  await conPerfil()
  await enAyuno()
  expect(screen.getByText('Puedes comer')).toBeTruthy()
  expect(screen.getByLabelText(/come una manzana/)).toBeTruthy()
  await tocar('Empezar ayuno')
  expect(de('/ayuno/empezar')[0].cuerpo).toMatchObject({ protocolo: '16:8', inicio: null })
  await avanzar(10 * 3_600_000)
  expect(screen.getByLabelText(/descansa/)).toBeTruthy()
})

it('ayuno: lo olvidado y el horario van en acordeones', async () => {
  await conPerfil()
  await enAyuno()
  await tocar(/^Olvidé anotar algo/)
  await tocar(/^Anotar una comida que no marqué/)
  await tocar('Día: Ayer')
  await tocar(/^Anotar comida de 30 min/)
  expect(de('/ayuno/comida/pasada')).toHaveLength(1)
  await tocar(/^Anotar un ayuno que no registré/)
  await tocar('Terminó: Anteayer')
  await tocar(/^Anotar ayuno de/)
  expect(de('/ayuno/olvidado')[0].cuerpo).toMatchObject({ protocolo: '14:10', metaHoras: 14 })
  await tocar(/^Mi meta/)
  await ponerHora('Hora de empezar', '20:37')
  await tocar('Guardar horario')
  expect(de('/ayuno/horario/guardar')[0].cuerpo).toEqual({ protocolo: '14:10', metaHoras: 14, inicioLocal: '20:37' })
})

it('sin consejos (uso en casa): el ayuno abre directo, sin aviso de salud ni notas', async () => {
  await conPerfil()
  await enAyuno()
  expect(screen.queryByText(/no es para todos/)).toBeNull()
  await tocar(/^Mi meta/)
  await tocar('Ver protocolos avanzados')
  await tocar('Protocolo: 20:4')
  expect(screen.queryByText(/protocolo avanzado/)).toBeNull()
  expect(screen.getByText('20 h')).toBeTruthy()
})

it('racha por días: tocarla abre el calendario; el protector se usa y se devuelve', async () => {
  jest.setSystemTime(new Date('2026-03-04T12:00:00'))
  await conPerfil()
  await tocar(/^Racha: 12 días/)
  expect(screen.getByText('12 días de racha')).toBeTruthy()
  expect(screen.getByText('La mejor: 20 días')).toBeTruthy()
  expect(screen.getByLabelText(/^3 .*mar.*: anillos cerrados$/)).toBeTruthy()
  expect(screen.getByLabelText(/^4 .*mar.*: 66 % de los anillos$/)).toBeTruthy()
  await tocar(/^3 .*mar.*: anillos cerrados$/)
  expect(screen.getByText(/25 min · 120 kcal · 2\.500 pasos · 1\.9 km/)).toBeTruthy()
  expect(screen.getByLabelText(/^1 .*mar.*: protegido$/)).toBeTruthy()
  await tocar('Mes anterior')
  await tocar('Cerrar')
  expect(screen.queryByText('12 días de racha')).toBeNull()

  await tocar('Usar protector de racha. Tienes 1')
  await tocar('Sí, protegerlo')
  expect(de('/semana/protector')).toHaveLength(1)
  expect(screen.getByText('Hoy está protegido')).toBeTruthy()
  /* El contador de abajo se entera sin recargar. */
  expect(screen.getByLabelText('Protectores de racha: 0')).toBeTruthy()
  await tocar('Devolver')
  expect(screen.getByLabelText('Protectores de racha: 1')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Usar protector de racha. Tienes 1' })).toBeTruthy()
})

it('sin protectores, Chadacami se va triste por la puerta y te lleva a las medallas', async () => {
  servidor['/semana/mia'] = conProtectores(0)
  await conPerfil()
  await tocar('Usar protector de racha. Tienes 0')
  expect(screen.getByText('No te quedan protectores')).toBeTruthy()
  expect(screen.getByLabelText(/se va por la puerta/)).toBeTruthy()
  expect(de('/semana/protector')).toHaveLength(0)
  await tocar('Ver mis medallas')
  expect(screen.getByText('Logros')).toBeTruthy()
})

it('si hoy ya entrenó no se ofrece protector', async () => {
  servidor['/semana/mia'] = { ...SEMANA, rachaDias: { ...SEMANA.rachaDias, hoyHecho: true } }
  await conPerfil()
  expect(screen.queryByRole('button', { name: /^Usar protector/ })).toBeNull()
})

it('mis colores: se elige mirando y queda en el perfil', async () => {
  await conPerfil()
  await pestana('Perfil')
  await tocar(/^Mis colores/)
  await tocar('Rosado')
  expect(de('/perfil/save').at(-1)?.cuerpo).toMatchObject({ entreno: { tema: 'rosado' } })
  expect(screen.getByRole('button', { name: 'Rosado', selected: true })).toBeTruthy()
  await tocar('Volver a Perfil')
  expect(screen.getByText('Rosado')).toBeTruthy()
})

it('hoy: lo demás va en una fila; libre se abre y se cierra, y perfil lleva a la guía del ícono', async () => {
  await conPerfil()
  expect(screen.getByText('¿Otra cosa hoy?')).toBeTruthy()
  await tocar('Entreno libre')
  expect(screen.getByRole('button', { name: 'Empezar entreno libre' })).toBeTruthy()
  await tocar('Cancelar')
  expect(screen.queryByRole('button', { name: 'Empezar entreno libre' })).toBeNull()
  await tocar('Fuerza: programas guiados')
  expect(screen.getByText('Programas de fuerza')).toBeTruthy()
  await pestana('Perfil')
  expect(screen.getByText('Semanas cumplidas')).toBeTruthy()
  await tocar('Ícono en tu pantalla')
  expect(screen.getByText('Ícono en tu pantalla')).toBeTruthy()
})

it('mi cuenta: descarga todo con las fotos, y borrar pide la clave correcta', async () => {
  await conPerfil()
  await pestana('Perfil')
  await tocar('Mis datos guardados y mi cuenta')
  await tocar('Descargar mis datos')
  expect(de('/cuenta/exportar')).toHaveLength(1)
  expect(de('/cuerpo/foto/get/f1')).toHaveLength(1)

  await tocar(/^Borrar mi cuenta: Para siempre/)
  expect(screen.getByRole('button', { name: 'Borrar mi cuenta ahora' })).toBeDisabled()
  escribir('Escribe tu clave para confirmar', 'mala')
  await tocar('Borrar mi cuenta ahora')
  await tocar('Sí, borrar todo')
  expect(de('/cuenta/borrar')[0].cuerpo).toEqual({ clave: 'mala' })
  /* Con la clave mala no pasa nada: sigue dentro. */
  expect(screen.getByText('Llévate tus datos')).toBeTruthy()

  escribir('Escribe tu clave para confirmar', 'buena')
  await tocar('Borrar mi cuenta ahora')
  await tocar('Sí, borrar todo')
  await avanzar(500)
  expect(screen.queryByText('Llévate tus datos')).toBeNull()
  expect([...memoria.keys()].filter((k) => k.startsWith('mwas.cache.1'))).toEqual([])
})

it('mi cuenta: cerrar sesión en todos lo dice al servidor y sale de aquí', async () => {
  await conPerfil()
  await pestana('Perfil')
  await tocar('Mis datos guardados y mi cuenta')
  await tocar('Cerrar sesión en todos')
  expect(de('/auth/salir-de-todo')).toHaveLength(0)
  await tocar('Sí, cerrar en todos')
  expect(de('/auth/salir-de-todo')).toHaveLength(1)
  expect(screen.queryByText('Llévate tus datos')).toBeNull()
})

it('ayuno: el mes se llena, cambia de mes, muestra el peso y borrar una fila se puede deshacer', async () => {
  const hace = (dias: number, h = 0) => new Date(Date.now() - (dias * 24 + h) * 3_600_000).toISOString()
  ayunosHechos = [
    { id: 'h1', protocolo: '14:10', metaHoras: 14, inicio: hace(0, 16), fin: hace(0, 1) },
    { id: 'h2', protocolo: '14:10', metaHoras: 14, inicio: hace(1, 10), fin: hace(1, 4) },
  ]
  medidas = [
    { fecha: aFecha(new Date(Date.now() - 20 * 864e5)), pesoKg: 80 },
    { fecha: aFecha(new Date(Date.now() - 2 * 864e5)), pesoKg: 79 },
  ]
  servidor['/ayuno/delete/h2'] = () => ((ayunosHechos = ayunosHechos.filter((x) => x.id !== 'h2')), true)
  await conPerfil()
  await enAyuno()
  await tocar(/^Historial/)
  expect(screen.getByText('Tu mes')).toBeTruthy()
  expect(screen.getByLabelText(/15 h 00 min, meta cumplida$/)).toBeTruthy()
  expect(screen.getByText('Tu peso en estos 30 días')).toBeTruthy()
  await tocar('Mes anterior')
  await tocar('Mes siguiente')
  const filas = () => screen.queryAllByRole('button', { name: /^Borrar el ayuno del/ })
  expect(filas()).toHaveLength(2)
  fireEvent.press(filas()[1])
  await avanzar()
  expect(filas()).toHaveLength(1)
  await tocar('Deshacer')
  expect(filas()).toHaveLength(2)
})

it('hoy: si pasó una semana sin pesarse, se anota ahí mismo; con «Hoy no» no insiste', async () => {
  await conPerfil()
  expect(screen.getByText('¿Te pesaste hoy?')).toBeTruthy()
  await tocar(/^¿Te pesaste hoy\?/)
  escribir('Peso (kg)', '77')
  await tocar('Guardar')
  expect(de('/cuerpo/medida/save')[0].cuerpo).toMatchObject({ fecha: aFecha(), pesoKg: 77 })
  expect(screen.getByText(/Peso anotado/)).toBeTruthy()
  medidas = [{ fecha: '2026-02-01', pesoKg: 80 }]
  await pestana('Perfil')
  await pestana('Hoy')
  await tocar('Hoy no')
  expect(screen.queryByText('¿Te pesaste hoy?')).toBeNull()
})

it('amigos: invitar copia o comparte un mensaje con el código', async () => {
  servidor['/semana/casa'] = CASA
  await conPerfil()
  await pestana('Amigos')
  await tocar('Invitar')
  expect(screen.getByText('ABCD2345')).toBeTruthy()
  const share = jest.fn(async (_: { text: string }) => undefined)
  Object.assign(navigator, { share })
  await tocar('Enviar invitación')
  expect(share.mock.calls[0][0].text).toContain('ABCD2345')
  delete (navigator as { share?: unknown }).share
})
