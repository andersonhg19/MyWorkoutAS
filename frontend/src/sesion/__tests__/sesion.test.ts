import { CintaFtms } from '../../cinta/ftms'
import { SimuladorCinta } from '../../cinta/simulador'
import { LIMITES_PRUDENTES } from '../../cinta/tipos'
import { kcalActivasPorMinuto, vo2 } from '../acsm'
import { Entreno, aplanar } from '../plan'
import { Anuncio, Sesion } from '../sesion'

const avanzar = (ms: number) => jest.advanceTimersByTimeAsync(ms)
const LIMITES = { ...LIMITES_PRUDENTES, velMax: 14, inclMax: 15, admiteInclinacion: true }

const ENTRENO: Entreno = {
  schema: 'treadmill-workout/1',
  id: 'prueba',
  name: 'Prueba',
  source: { name: 'Propio', license: 'Propio' },
  steps: [
    { type: 'steady', duration: 20, speed: 3, incline: 0, intent: 'calentar' },
    {
      type: 'repeat',
      times: 2,
      steps: [
        { type: 'steady', duration: 20, speed: 6, incline: 2, intent: 'caminar' },
        { type: 'steady', duration: 20, speed: 4, incline: 0, intent: 'recuperar' },
      ],
    },
  ],
}

const preparar = async (conPlan = true, alturaCm?: number) => {
  const sim = new SimuladorCinta({ protocolos: ['ftms'] })
  const cinta = (await CintaFtms.conectar(sim))!
  const tramos = conPlan ? aplanar(ENTRENO, cinta.limites, { velMax: 12, inclMax: 10 }).tramos : undefined
  const sesion = new Sesion({ cinta, pesoKg: 80, alturaCm, tramos, velocidadInicial: 3 })
  const anuncios: Anuncio[] = []
  sesion.alAnunciar((a) => anuncios.push(a))
  return { sim, sesion, anuncios }
}

beforeEach(() => jest.useFakeTimers())
afterEach(() => jest.useRealTimers())

describe('aplanar', () => {
  it('desenrolla repeticiones y recorta a los topes avisando', () => {
    const { tramos, recortado } = aplanar(ENTRENO, LIMITES, { velMax: 5, inclMax: 10 })
    expect(tramos.map((t) => t.velocidad)).toEqual([3, 5, 4, 5, 4])
    expect(tramos[4].hasta).toBe(100)
    expect(recortado).toBe(true)
  })

  it('parte las rampas y llega exacto al final', () => {
    const { tramos } = aplanar(
      { ...ENTRENO, steps: [{ type: 'ramp', duration: 60, from: { speed: 3 }, to: { speed: 6 }, intent: 'calentar' }] },
      LIMITES,
      { velMax: 12, inclMax: 10 },
    )
    expect(tramos.map((t) => t.velocidad)).toEqual([3, 4, 5, 6])
    expect(tramos.map((t) => t.continua)).toEqual([false, true, true, true])
  })

  it('rechaza pasos rotos o un plan vacío', () => {
    const con = (steps: Entreno['steps']) => () => aplanar({ ...ENTRENO, steps }, LIMITES, { velMax: 9, inclMax: 9 })
    expect(con([])).toThrow('vacío')
    expect(con([{ type: 'steady', duration: 0, speed: 3, intent: 'caminar' }])).toThrow('no válido')
  })
})

describe('ACSM', () => {
  it('coincide con el cálculo a mano', () => {
    expect(vo2(6, 5)).toBeCloseTo(22.5) // 10 + 9 + 3,5
    expect(vo2(10, 0)).toBeCloseTo(36.83, 1)
    expect(kcalActivasPorMinuto(6, 5, 80)).toBeCloseTo(7.6)
    expect(kcalActivasPorMinuto(0, 5, 80)).toBe(0)
  })
})

describe('sesión', () => {
  it('sigue el plan entero, anuncia los cambios y para la banda al final', async () => {
    const { sim, sesion, anuncios } = await preparar()
    await sesion.empezar()
    await avanzar(15000)
    expect(sim.objetivoV).toBe(3)
    await avanzar(18000)
    expect(sim.objetivoV).toBe(6)
    expect(sesion.estado).toMatchObject({ tramo: 1, fase: 'andando' })
    await avanzar(85000)
    expect(sesion.estado).toMatchObject({ planTerminado: true, deteniendo: false, fase: 'pausada' })
    expect(sim.velocidad).toBe(0)
    expect(anuncios.filter((a) => a.tipo === 'cambio')).toHaveLength(4)
    expect(anuncios.filter((a) => a.tipo === 'cuenta')).toHaveLength(12)
  })

  it('una rampa se cuenta como un solo tramo', async () => {
    const { cinta } = { cinta: (await CintaFtms.conectar(new SimuladorCinta({ protocolos: ['ftms'] })))! }
    const { tramos } = aplanar(
      {
        ...ENTRENO,
        steps: [
          { type: 'ramp', duration: 60, from: { speed: 2 }, to: { speed: 4 }, intent: 'calentar' },
          { type: 'steady', duration: 60, speed: 4, intent: 'caminar' },
        ],
      },
      cinta.limites,
      { velMax: 12, inclMax: 10 },
    )
    const sesion = new Sesion({ cinta, pesoKg: 80, tramos })
    const cuentas: number[] = []
    sesion.alAnunciar((a) => a.tipo === 'cuenta' && cuentas.push(a.faltan))
    await sesion.empezar()
    await avanzar(13000)
    expect(sesion.estado.restanTramo).toBeGreaterThan(45)
    await avanzar(60000)
    expect(cuentas).toEqual([3, 2, 1])
    expect(sesion.estado.tramo).toBe(4)
  })

  it('un ajuste a mano vale hasta el siguiente tramo', async () => {
    const { sim, sesion } = await preparar()
    await sesion.empezar()
    await avanzar(8000)
    await sesion.ajustar({ velocidad: 3.5 })
    await avanzar(4000)
    expect(sim.objetivoV).toBe(3.5)
    expect(sesion.estado.aMano).toBe(true)
    await avanzar(18000)
    expect(sim.objetivoV).toBe(6)
    expect(sesion.estado.aMano).toBe(false)
  })

  it('la distancia integrada coincide con la de la cinta', async () => {
    const { sim, sesion } = await preparar(false)
    await sesion.empezar()
    await avanzar(120000)
    expect(Math.abs(sesion.estado.distanciaM - sim.distancia)).toBeLessThan(1)
    expect(sesion.estado.kcal).toBeGreaterThan(0)
    expect(sesion.muestras.length).toBeGreaterThan(20)
    /* Sin estatura se estima con la media: la pantalla nunca se queda sin pasos. */
    expect(sesion.estado.pasos).toBeGreaterThan(100)
  })

  it('cuenta pasos con estatura y solo los minutos a 3 MET o más como activos', async () => {
    const { sesion } = await preparar(false, 170)
    await sesion.empezar()
    await avanzar(120000)
    /* A 3 km/h en plano: ≈ 2,8 MET y ≈ 93 pasos/min, por debajo de los dos umbrales. */
    expect(sesion.estado.pasos).toBeGreaterThan(150)
    expect(sesion.estado.segundosActivos).toBe(0)
    await sesion.ajustar({ velocidad: 5 })
    await avanzar(60000)
    expect(sesion.estado.segundosActivos).toBeGreaterThan(40)
  })

  it('la pausa no suma tiempo y reanudar retoma el tramo', async () => {
    const { sim, sesion } = await preparar()
    await sesion.empezar()
    await avanzar(10000)
    await sesion.pausar()
    await avanzar(5000)
    const { segundos } = sesion.estado
    await avanzar(30000)
    expect(sesion.estado).toMatchObject({ segundos, fase: 'pausada' })
    await sesion.reanudar()
    await avanzar(6000)
    expect(sim.objetivoV).toBe(3)
  })

  it('sacar la llave deja la sesión en pausa, no la termina', async () => {
    const { sim, sesion } = await preparar()
    await sesion.empezar()
    await avanzar(10000)
    sim.sacarLlave()
    await avanzar(1000)
    expect(sesion.estado.fase).toBe('pausada')
    expect(sesion.estado.distanciaM).toBeGreaterThan(0)
  })

  it('al reconectar no manda ninguna velocidad por su cuenta', async () => {
    const { sim, sesion } = await preparar()
    await sesion.empezar()
    await avanzar(10000)
    sim.perderConexion()
    expect(sesion.estado.fase).toBe('desconectada')
    const otra = new SimuladorCinta({ protocolos: ['ftms'] })
    sesion.cambiarCinta((await CintaFtms.conectar(otra))!)
    await avanzar(60000)
    expect(otra.ordenes.filter((o) => !o.startsWith('ftms:0'))).toEqual([])
  })

  it('avisa si la cinta no confirma la parada', async () => {
    const { sim, sesion } = await preparar(false)
    await sesion.empezar()
    await avanzar(10000)
    sim.canal = () => null
    ;(sim as unknown as { recibirFtms: () => void }).recibirFtms = () => undefined
    void sesion.parar()
    await avanzar(5000)
    expect(sesion.estado.sinConfirmarParada).toBe(true)
  })

  it('el pulso de la banda externa manda sobre el de la cinta y caduca', async () => {
    const { sesion } = await preparar(false)
    sesion.recibirPulso(121)
    sesion.recibirPulso(999)
    await avanzar(500)
    expect(sesion.estado.pulso).toBe(121)
    await avanzar(12000)
    expect(sesion.estado.pulso).toBeNull()
  })

  describe('nunca se queda sin STOP', () => {
    it('desde que se pide arrancar ya está en "cuenta", y salir de la consola para la banda', async () => {
      const { sim, sesion } = await preparar(false)
      void sesion.empezar()
      expect(sesion.estado.fase).toBe('cuenta')
      await avanzar(100)
      sesion.terminar()
      await avanzar(15000)
      expect(sim.velocidad).toBe(0)
    })
    it('STOP en la cuenta 3-2-1 vuelve a "lista" y no deja una velocidad pendiente', async () => {
      const { sim, sesion } = await preparar(false)
      const arranque = sesion.empezar()
      void sesion.parar()
      await avanzar(6000)
      await arranque
      expect(sesion.estado).toMatchObject({ fase: 'lista', deteniendo: false, segundos: 0 })
      expect(sim.velocidad).toBe(0)
    })
    it('si la cinta no arranca, a los 15 s se puede intentar otra vez', async () => {
      const { sim, sesion } = await preparar(false)
      Object.assign(sim, { iniciar: () => undefined })
      await sesion.empezar()
      await avanzar(14000)
      expect(sesion.estado.fase).toBe('cuenta')
      await avanzar(2000)
      expect(sesion.estado.fase).toBe('lista')
    })
  })

  it('un pulso imposible de la cinta se descarta', async () => {
    const { sesion } = await preparar(false)
    const recibir = (sesion as unknown as { recibir: (l: object) => void }).recibir.bind(sesion)
    recibir({ ...sesion.estado.lectura, pulso: 255 })
    expect(sesion.estado.pulso).toBeNull()
    recibir({ ...sesion.estado.lectura, pulso: 120 })
    expect(sesion.estado.pulso).toBe(120)
  })
})
