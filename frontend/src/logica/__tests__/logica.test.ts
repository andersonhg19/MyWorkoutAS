import AsyncStorage from '@react-native-async-storage/async-storage'

import { urlApi } from '@config'
import { ErrorApi, SIN_RED } from '@servicios/api'
import { ApiCasa, Perfil, Sensacion, aServidor } from '@servicios/casa'
import { aplanar, duracionDe, kcalActivasPorMinuto, vaCorriendo } from '@sesion'

import { CRIBADO, RespuestasCribado, sesionDelPlan } from '../../planes'
import { SesionGuardada, cambiarSesion, guardarSesion, leerSesiones } from '../almacen'
import { subirPendientes } from '../cola'
import { LIMITES_VISTA, sueltasDe } from '../entrenos'
import { aFecha, uuid } from '../formato'
import { importarEntreno } from '../importar'
import { MiPlan, alVolver, empezarPlan, perfilDeEntreno, proximaSesion, registrar, sesionQueToca } from '../miPlan'
import { limitesDeUso, propuestaDe, topeDeSalud } from '../propuesta'

const memoria = new Map<string, string>()
beforeEach(() => {
  memoria.clear()
  jest.mocked(AsyncStorage.getItem).mockImplementation(async (k) => memoria.get(k) ?? null)
  jest.mocked(AsyncStorage.setItem).mockImplementation(async (k, v) => void memoria.set(k, v))
})

const SANO = Object.fromEntries(CRIBADO.map((q) => [q.id, q.efecto === 'base'])) as RespuestasCribado
const perfil = (x: Partial<Perfil> = {}, cribado: RespuestasCribado = {}): Perfil => ({
  nombre: 'Ana',
  nacimiento: 1990,
  sexo: 'X',
  pesoKg: 70,
  alturaCm: 170,
  velMax: 8,
  inclMax: 10,
  diasSemana: 3,
  enTabla: true,
  entreno: { nivel: 'poco', objetivo: 'habito', minutos: 30, corre: false, cribado: { ...SANO, ...cribado } },
  ...x,
})
const sesion = (x: Partial<SesionGuardada> = {}): SesionGuardada => ({
  id: uuid(),
  inicio: '2026-03-02T12:00:00.000Z',
  fin: '2026-03-02T12:30:00.000Z',
  nombre: 'Libre',
  segundos: 1800,
  distanciaM: 2400,
  desnivelM: 10,
  kcal: 150,
  muestras: [
    { s: 5, v: 5, i: 1, p: 100 },
    { s: 10, v: 5, i: 1, p: 121 },
    { s: 15, v: 5, i: 1, p: null },
  ],
  usuario: 1,
  estado: 'pendiente',
  ...x,
})

it('la API sale de la dirección de la web', () => {
  expect(urlApi({ protocol: 'https:', hostname: 'casa.ts.net' }, '')).toBe('https://casa.ts.net:7061')
  expect(urlApi({ protocol: 'http:', hostname: 'localhost' }, '')).toBe('http://localhost:8961')
  expect(urlApi(undefined, '')).toBe('http://localhost:8961')
  expect(urlApi(undefined, 'https://x/')).toBe('https://x')
})

it('un trote a 7 km/h cuesta como correr solo si el plan pedía correr', () => {
  expect(vaCorriendo(7)).toBe(false)
  expect(vaCorriendo(7, true)).toBe(true)
  expect(vaCorriendo(5, true)).toBe(false)
  expect(kcalActivasPorMinuto(7, 0, 70, true)).toBeCloseTo(2 * kcalActivasPorMinuto(7, 0, 70, false))
})

it('los id son UUID v4 y no se repiten', () => {
  const ids = Array.from({ length: 50 }, uuid)
  ids.forEach((x) => expect(x).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/))
  expect(new Set(ids).size).toBe(50)
  expect(aFecha(new Date(2026, 2, 5, 23, 59))).toBe('2026-03-05')
})

describe('cola de entrenos', () => {
  const api = (guardar: (s: SesionGuardada) => Promise<unknown>) => ({ guardarSesion: guardar }) as unknown as ApiCasa

  it('sube solo lo pendiente de esta persona, de lo más viejo a lo más nuevo, con el pulso resumido', async () => {
    await guardarSesion(sesion({ nombre: 'A' }))
    await guardarSesion(sesion({ nombre: 'B' }))
    await guardarSesion(sesion({ nombre: 'de otra', usuario: 2 }))
    await guardarSesion(sesion({ nombre: 'sin cuenta', usuario: undefined, estado: undefined }))
    const subidas: string[] = []
    const n = await subirPendientes(
      1,
      api(async (s) => void subidas.push(s.nombre)),
    )
    expect([n, subidas]).toEqual([0, ['A', 'B']])
    expect((await leerSesiones()).filter((s) => s.estado === 'subida')).toHaveLength(2)
    expect(aServidor(sesion())).toMatchObject({ pulsoMedio: 111, pulsoMax: 121, manual: false })
    expect(aServidor(sesion({ muestras: [] })).pulsoMedio).toBeNull()
  })
  it('sin red se detiene y no pierde nada; un rechazo del servidor no bloquea a los demás', async () => {
    await guardarSesion(sesion({ nombre: 'A' }))
    await guardarSesion(sesion({ nombre: 'B' }))
    expect(
      await subirPendientes(
        1,
        api(() => Promise.reject(new ErrorApi('', SIN_RED))),
      ),
    ).toBe(2)
    expect(
      await subirPendientes(
        1,
        api(() => Promise.reject(new ErrorApi('', 500))),
      ),
    ).toBe(2)
    expect(
      await subirPendientes(
        1,
        api(() => Promise.reject(new Error('raro'))),
      ),
    ).toBe(2)
    const n = await subirPendientes(
      1,
      api((s) => (s.nombre === 'A' ? Promise.reject(new ErrorApi('viejo', 120)) : Promise.resolve())),
    )
    expect(n).toBe(0)
    expect((await leerSesiones()).map((s) => s.estado)).toEqual(['subida', 'rechazada'])
  })
  it.each([101, 102, 103, 121])('con el código %i espera, y los demás siguen', async (codigo) => {
    await guardarSesion(sesion({ nombre: 'A' }))
    await guardarSesion(sesion({ nombre: 'B' }))
    const n = await subirPendientes(
      1,
      api((s) => (s.nombre === 'A' ? Promise.reject(new ErrorApi('', codigo)) : Promise.resolve())),
    )
    expect([n, (await leerSesiones()).map((s) => s.estado)]).toEqual([1, ['subida', 'pendiente']])
  })
  it('dos pasadas a la vez mandan cada entreno una sola vez', async () => {
    await guardarSesion(sesion())
    const guardar = jest.fn(() => Promise.resolve())
    await Promise.all([subirPendientes(1, api(guardar)), subirPendientes(1, api(guardar))])
    expect(guardar).toHaveBeenCalledTimes(1)
  })
  it('sin nombre o con un pulso imposible, se manda algo que el servidor acepta', () => {
    const muestras = [255, 120].map((p, i) => ({ s: i * 5, v: 4, i: 0, p }))
    expect(aServidor(sesion({ nombre: ' ', muestras }))).toMatchObject({ nombre: 'Entreno', pulsoMax: 120 })
  })
  it('guardar a la vez no pisa, y al llenarse nunca se va lo pendiente', async () => {
    const primera = sesion({ nombre: 'primera' })
    await Promise.all([guardarSesion(primera), guardarSesion(sesion()), cambiarSesion(primera.id, { kcal: 1 })])
    expect(await leerSesiones()).toHaveLength(2)
    for (let i = 0; i < 101; i += 1) await guardarSesion(sesion({ estado: 'subida' }))
    const lista = await leerSesiones()
    expect(lista).toHaveLength(100)
    expect(lista.find((s) => s.nombre === 'primera')?.kcal).toBe(1)
  })
  it('un dato roto en el dispositivo no tumba la app', async () => {
    memoria.set('mwas.sesiones', '{roto')
    expect(await leerSesiones()).toEqual([])
  })
})

describe('mi plan', () => {
  const p = perfil()
  const limites = limitesDeUso(p, undefined)
  const hacer = (m: MiPlan, parte = 1, sensacion?: Sensacion) => {
    const s = sesionDelPlan(m.id, m.nivel, m.semana, sesionQueToca(m, 3) ?? 1, perfilDeEntreno(p), limites, m.ajuste)
    return registrar(m, s, { segundos: s.minutosPrevistos * 60 * parte, hoy: '2026-03-04' }, sensacion, 3)
  }
  const semana = (m: MiPlan, sensacion?: Sensacion) => {
    let x = m
    for (let i = 0; i < 7 && x.semana === m.semana && x.historial.length === m.historial.length; i += 1) {
      x = hacer(x, 1, sensacion)
    }
    return x
  }

  it('completar la semana sube; con dolor baja; con cansancio repite', () => {
    const m = empezarPlan('primeros-pasos', 'principiante', '2026-03-02')
    expect(hacer(m).hechas).toHaveLength(1)
    const dos = semana(m)
    expect(dos).toMatchObject({ semana: 2, hechas: [] })
    expect(dos.mensaje).toMatch(/Vas bien/)
    expect(semana(dos, 'dolor').semana).toBe(1)
    expect(semana(dos, 'cansancio').semana).toBe(2)
    expect(semana(semana(m, 'facil'), 'facil').ajuste).toMatchObject({ ritmo: 1, inclExtra: 1 })
  })
  it('una sesión cortada antes de la mitad sigue pendiente', () => {
    const m = empezarPlan('primeros-pasos', 'principiante', '2026-03-02')
    expect(hacer(m, 0.3)).toBe(m)
    expect(hacer(m, 0.3, 'dolor').hechas).toHaveLength(1)
  })
  it('al terminar el plan se acaba; un ciclo vuelve a la semana 1', () => {
    const final = (id: 'primeros-pasos' | 'salud-oms') => {
      let m = empezarPlan(id, id === 'salud-oms' ? 'intermedio' : 'principiante', '2026-03-02')
      for (let i = 0; i < 30 && !m.terminado && (i === 0 || m.semana !== 1); i += 1) m = semana(m)
      return m
    }
    expect(final('primeros-pasos').terminado).toBe(true)
    expect(proximaSesion(final('primeros-pasos'), perfilDeEntreno(p), limites)).toBeNull()
    expect(final('salud-oms')).toMatchObject({ semana: 1, terminado: false })
    expect(JSON.stringify(final('salud-oms')).length).toBeLessThan(8000)
  })
  it('después de un descanso retrocede lo justo y avisa', () => {
    const m = semana(semana(empezarPlan('primeros-pasos', 'principiante', '2026-03-02')))
    expect(alVolver(m, '2026-03-08')).toBe(m)
    expect(alVolver(m, '2026-03-13')).toMatchObject({ semana: 2, ajustePrimera: { topeZona: 3 } })
    expect(alVolver(m, '2026-06-13').revisarSalud).toBe(true)
  })
})

describe('propuesta de hoy', () => {
  const hoy = '2026-03-04'
  const de = (p: Perfil) => propuestaDe(p, p, undefined, hoy)

  it('sin plan recomienda uno; con plan da la sesión que toca dentro de su tiempo y sus límites', () => {
    const r = de(perfil())
    expect(r.tipo).toBe('recomendado')
    const x = de(
      perfil({
        plan: empezarPlan('cuesta-amable', 'principiante', hoy),
        velMax: 5,
        inclMax: 3,
        entreno: { ...perfil().entreno, minutos: 20 },
      }),
    )
    if (x.tipo !== 'sesion') throw new Error(x.tipo)
    const { tramos } = aplanar(x.sesion, LIMITES_VISTA, { velMax: 5, inclMax: 3 })
    expect(Math.max(...tramos.map((t) => t.velocidad))).toBeLessThanOrEqual(5)
    expect(Math.max(...tramos.map((t) => t.inclinacion))).toBeLessThanOrEqual(3)
    expect(duracionDe(tramos)).toBeLessThanOrEqual(20 * 60)
  })
  it('una señal de alarma frena el plan; con visto bueno, solo suave', () => {
    expect(de(perfil({}, { pecho: true })).tipo).toBe('consulta')
    expect(de(perfil({}, { diagnostico: true })).tipo).toBe('consulta')
    const ok = perfil({}, { diagnostico: true, vistoBueno: true })
    expect(de(ok).tipo).toBe('recomendado')
    expect(topeDeSalud(ok)).toBe(2)
    expect(topeDeSalud(perfil({}, { activo: false }))).toBe(3)
    expect(topeDeSalud(perfil())).toBeUndefined()
    expect(
      de(perfil({ plan: { ...empezarPlan('primeros-pasos', 'principiante', hoy), revisarSalud: true } })).tipo,
    ).toBe('consulta')
  })
  it('plan terminado: propone el siguiente; sin inclinación no pide cuesta', () => {
    const x = de(
      perfil({
        plan: { ...empezarPlan('primeros-pasos', 'principiante', hoy), terminado: true, mensaje: 'Terminaste' },
      }),
    )
    expect(x).toMatchObject({ tipo: 'recomendado', mensaje: 'Terminaste', plan: { id: 'salud-oms' } })
    expect(limitesDeUso(perfil(), { ...LIMITES_VISTA, velMax: 6, admiteInclinacion: false })).toMatchObject({
      velMax: 6,
      inclMax: 0,
    })
  })
})

it('los ritmos que dice la persona llegan al plan, y el trote nunca supera al de 5 km', () => {
  const p = perfil({ entreno: { ...perfil().entreno, corre: true, ritmoCaminar: 5.5, ritmoTrotar: 9, ritmo5k: 8.4 } })
  expect(perfilDeEntreno(p)).toMatchObject({ ritmoCaminar: 5.5, ritmoTrotar: 8, ritmo5k: 8.4 })
  expect(sueltasDe(p, p, undefined).length).toBeGreaterThan(sueltasDe(null, p, undefined).length)
})

describe('importar', () => {
  const tramosDe = (archivo: string, texto: string) =>
    aplanar(importarEntreno(archivo, texto, 10), LIMITES_VISTA, { velMax: 20, inclMax: 15 }).tramos

  it('lee QZ: filas, repeticiones y -1 como "sin cambio"', () => {
    const t = tramosDe(
      'mi_cuesta.xml',
      `<?xml version="1.0"?><rows><!-- x --><row duration="00:05:00" speed="4,5" inclination="1" forcespeed="1"/>
       <repeat times="2"><row duration="00:01:00" speed="8" inclination="-1"/><row duration="90" speed="-1"/></repeat></rows>`,
    )
    expect(t.map((x) => [x.hasta - x.desde, x.velocidad, x.inclinacion, x.intencion])).toEqual([
      [300, 4.5, 1, 'caminar'],
      [60, 8, 0, 'correr'],
      [90, 8, 0, 'correr'],
      [60, 8, 0, 'correr'],
      [90, 8, 0, 'correr'],
    ])
    expect(importarEntreno('mi_cuesta.xml', '<rows><row duration="60" speed="5"/></rows>', 10).name).toBe('mi cuesta')
  })
  it('lee Zwift como fracción del ritmo de la persona', () => {
    const t = tramosDe(
      'x.zwo',
      `<workout_file><name><![CDATA[Series & más]]></name><sportType>run</sportType><workout>
        <Warmup Duration="60" PowerLow="0.4" PowerHigh="0.6"/><SteadyState Duration="120" Power="0.8"></SteadyState>
        <IntervalsT Repeat="2" OnDuration="30" OffDuration="60" OnPower="1.1" OffPower="0.5"/>
        <FreeRun Duration="60"/><Ramp Duration="30"/><textevent message="hola"/><Cooldown Duration="60"/></workout></workout_file>`,
    )
    expect(t.filter((x) => !x.continua).map((x) => x.velocidad)).toEqual([4, 8, 11, 5, 11, 5, 6, 6, 7])
  })
  it('lee su propio formato y rechaza lo que no sirve con un mensaje claro', () => {
    const propio = { schema: 'treadmill-workout/1', name: 'Mía', steps: [{ type: 'steady', duration: 60, speed: 5 }] }
    expect(importarEntreno('a.json', JSON.stringify(propio), 10).id).toBe('importado-mía')
    const malos: [string, RegExp][] = [
      ['{"a":1}', /no es un entreno/],
      ['<otro/>', /No reconocemos/],
      ['<rows><row duration="60" speed="rápido"/></rows>', /número/],
      ['<rows></rows>', /vacío/],
      ['<rows><row></rows>', /mal formado/],
      ['<workout_file><sportType>bike</sportType></workout_file>', /bicicleta/],
      ['x'.repeat(500_001), /grande/],
    ]
    malos.forEach(([texto, error]) => expect(() => importarEntreno('a.xml', texto, 10)).toThrow(error))
  })
})
