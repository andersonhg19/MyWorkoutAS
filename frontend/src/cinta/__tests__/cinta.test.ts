import { sinPulso } from '../bitacora'
import { conectarCinta } from '../conectar'
import { leerDatosFtms } from '../ftms'
import { OpcionesSimulador, SimuladorCinta } from '../simulador'
import { Cinta, Protocolo } from '../tipos'
import { Ensamblador, armarTrama } from '../tramasFitshow'

const avanzar = (ms: number) => jest.advanceTimersByTimeAsync(ms)

const preparar = async (protocolo: Protocolo, op: OpcionesSimulador = {}) => {
  const sim = new SimuladorCinta({ protocolos: [protocolo], ...op })
  const cinta = await conectarCinta(sim)
  await avanzar(2000)
  return { sim, cinta }
}

const andar = async (cinta: Cinta, velocidad = 5) => {
  await cinta.iniciar()
  await cinta.fijar({ velocidad })
  await avanzar(9000)
}

beforeEach(() => jest.useFakeTimers())
afterEach(() => jest.useRealTimers())

describe('la bitácora no lleva el pulso', () => {
  it('lo tapa en FTMS sin tocar lo demás', () => {
    /* Banderas: velocidad, distancia (bit 2), kcal (bit 7) y pulso (bit 8). */
    const b = Uint8Array.from([0x84, 0x01, 0xf4, 0x01, 1, 0, 0, 50, 0, 0, 0, 0, 142])
    expect(leerDatosFtms(b).pulso).toBe(142)
    const t = sinPulso('2acd', b)
    expect(leerDatosFtms(t)).toEqual({ ...leerDatosFtms(b), pulso: null })
    expect(sinPulso('2acd', Uint8Array.from([0, 0, 142, 0]))[2]).toBe(142)
  })
  it('lo tapa en FitShow, con el byte de control que lo delataría', () => {
    const b = armarTrama([0x51, 3, 45, 0, 10, 0, 0, 0, 5, 0, 20, 0, 142])
    const t = sinPulso('fff1', b)
    expect(Array.from(t).includes(142)).toBe(false)
    expect(t[t.length - 2]).toBe(0)
    expect(Array.from(t.slice(0, 13))).toEqual(Array.from(b.slice(0, 13)))
  })
  it('del sensor de pulso no guarda nada', () => expect(sinPulso('2a37', Uint8Array.from([0, 142]))).toHaveLength(0))
})

describe('tramas', () => {
  it('arma las tramas documentadas', () => {
    expect([...armarTrama([0x51])]).toEqual([0x02, 0x51, 0x51, 0x03])
    expect([...armarTrama([0x53, 0x02, 0x32, 0x00])]).toEqual([0x02, 0x53, 0x02, 0x32, 0x00, 0x63, 0x03])
    expect([...armarTrama([0x53, 0x03])]).toEqual([0x02, 0x53, 0x03, 0x50, 0x03])
  })

  it('une tramas partidas, con ruido y con 0x03 entre los datos', () => {
    const e = new Ensamblador()
    const t = armarTrama([0x51, 3, 0x50, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0])
    expect(e.recibir(Uint8Array.from([0xff, 0, ...t.slice(0, 5)]))).toHaveLength(0)
    const cargas = e.recibir(Uint8Array.from([...t.slice(5), ...armarTrama([0x51, 0])]))
    expect(cargas.map((c) => c.length)).toEqual([13, 2])
  })

  it('lee FTMS y aguanta paquetes cortos', () => {
    expect(leerDatosFtms(Uint8Array.from([0x08, 0, 0xf4, 1, 0xec, 0xff, 0, 0]))).toEqual({
      velocidad: 5,
      inclinacion: -2,
    })
    expect(leerDatosFtms(Uint8Array.from([0x0c, 0, 0xf4, 1, 9]))).toEqual({ velocidad: 5 })
  })
})

describe.each<Protocolo>(['ftms', 'fitshow'])('cinta por %s', (protocolo) => {
  it('lee los límites de la máquina', async () => {
    const { cinta } = await preparar(protocolo)
    expect(cinta.protocolo).toBe(protocolo)
    expect(cinta.limites).toMatchObject({
      velMin: 1,
      velMax: 14,
      inclMax: 15,
      admiteInclinacion: true,
      confirmados: true,
    })
  })

  it('guarda el objetivo durante la cuenta 3-2-1 y lo aplica al andar', async () => {
    const { cinta } = await preparar(protocolo)
    await cinta.iniciar()
    await cinta.fijar({ velocidad: 5 })
    await cinta.fijar({ inclinacion: 3 })
    await avanzar(1000)
    expect(cinta.ultima.estado).toBe('cuenta')
    await avanzar(9000)
    expect(cinta.ultima).toMatchObject({ estado: 'corriendo', velocidad: 5, inclinacion: 3 })
  })

  it('cambiar solo la inclinación no toca la velocidad', async () => {
    const { sim, cinta } = await preparar(protocolo)
    await andar(cinta)
    await cinta.fijar({ inclinacion: 4 })
    await avanzar(5000)
    expect(sim.objetivoV).toBe(5)
    expect(cinta.ultima.inclinacion).toBe(4)
  })

  it('recorta a los límites y rechaza números rotos', async () => {
    const { sim, cinta } = await preparar(protocolo)
    await andar(cinta)
    await cinta.fijar({ velocidad: 99 })
    await avanzar(1000)
    expect(sim.objetivoV).toBe(14)
    await expect(cinta.fijar({ velocidad: NaN })).rejects.toThrow('Velocidad')
  })

  it('STOP detiene la banda y anula lo que estaba en cola', async () => {
    const { sim, cinta } = await preparar(protocolo)
    await andar(cinta)
    void cinta.fijar({ velocidad: 10 })
    void cinta.parar()
    await avanzar(1000)
    expect(sim.objetivoV).toBe(0)
    await avanzar(8000)
    expect(cinta.ultima).toMatchObject({ estado: 'detenida', velocidad: 0 })
  })

  it('STOP durante la cuenta impide que arranque con el objetivo pendiente', async () => {
    const { sim, cinta } = await preparar(protocolo)
    await cinta.iniciar()
    await cinta.fijar({ velocidad: 8 })
    await avanzar(1000)
    await cinta.parar()
    await avanzar(8000)
    expect(sim.velocidad).toBe(0)
  })

  it('pausa y vuelve a andar sin recordar la velocidad de antes', async () => {
    const { sim, cinta } = await preparar(protocolo)
    await andar(cinta)
    await cinta.pausar()
    await avanzar(8000)
    expect(cinta.ultima.estado).toBe('pausada')
    await cinta.iniciar()
    await avanzar(6000)
    expect(sim.velocidad).toBe(1)
  })

  it('si alguien cambia la velocidad en la consola, manda la consola', async () => {
    const { sim, cinta } = await preparar(protocolo)
    await andar(cinta)
    sim.tocarConsola(3)
    await avanzar(10000)
    expect(cinta.ultima.velocidad).toBe(3)
    expect(sim.objetivoV).toBe(3)
  })

  it('repite la orden si la cinta no reacciona', async () => {
    const { sim, cinta } = await preparar(protocolo, { ordenesSordas: 1 })
    await andar(cinta, 6)
    expect(sim.objetivoV).toBe(6)
  })

  it('la llave de seguridad borra el objetivo', async () => {
    const { sim, cinta } = await preparar(protocolo)
    await andar(cinta)
    sim.sacarLlave()
    await avanzar(1000)
    expect(cinta.ultima.estado).toBe('llave')
  })

  it('tras perder la conexión avisa y no manda nada más', async () => {
    const { sim, cinta } = await preparar(protocolo)
    await andar(cinta)
    const aviso = jest.fn()
    cinta.alCortarse(aviso)
    sim.perderConexion()
    const ordenes = sim.ordenes.length
    await avanzar(10000)
    expect(aviso).toHaveBeenCalledTimes(1)
    expect(sim.ordenes).toHaveLength(ordenes)
    await expect(cinta.fijar({ velocidad: 3 })).rejects.toThrow('no está conectada')
  })
})

/* Caso real con StrideFree: la app decía 3,0 y la Centurfit seguía a 0,8 hasta que se tocó un botón. */
describe.each<Protocolo>(['ftms', 'fitshow'])('arranque sordo por %s', (protocolo) => {
  const arrancar = async (op: OpcionesSimulador) => {
    const { sim, cinta } = await preparar(protocolo, { arranque: 0.8, ...op })
    await cinta.iniciar()
    await cinta.fijar({ velocidad: 3 })
    return { sim, cinta }
  }

  it('si la cinta tira la orden mientras arranca, la repite y llega a 3,0', async () => {
    const { sim, cinta } = await arrancar({ sordaAlArrancarMs: 3000 })
    await avanzar(5000)
    expect(cinta.ultima.velocidad).toBe(0.8)
    await avanzar(10000)
    expect(sim.velocidad).toBe(3)
    expect(cinta.ultima.velocidad).toBe(3)
  })

  it('si la persona cambia la velocidad en la consola, no se la pisa', async () => {
    const { sim, cinta } = await arrancar({})
    await avanzar(6000)
    sim.tocarConsola(1.8)
    await avanzar(15000)
    expect(cinta.ultima.velocidad).toBe(1.8)
  })
})

describe('rarezas', () => {
  it('descarta una trama suelta con el doble de velocidad', async () => {
    const { sim, cinta } = await preparar('fitshow')
    await andar(cinta)
    const vistas: number[] = []
    cinta.alLeer((l) => vistas.push(l.velocidad))
    sim.enviarFs([0x51, 3, 100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])
    await avanzar(2000)
    expect(Math.max(...vistas)).toBe(5)
  })

  it('usa la orden de pausa antigua si la nueva no hace efecto', async () => {
    const { cinta } = await preparar('fitshow', { soloPausaVieja: true })
    await andar(cinta)
    await cinta.pausar()
    await avanzar(9000)
    expect(cinta.ultima.estado).toBe('pausada')
  })

  it('si FTMS niega el control y hay FitShow, usa FitShow', async () => {
    const sim = new SimuladorCinta({ negarControl: true })
    expect((await conectarCinta(sim)).protocolo).toBe('fitshow')
  })

  it('si solo hay FTMS y niega el control, queda en solo lectura', async () => {
    const { cinta } = await preparar('ftms', { negarControl: true })
    expect(cinta.controlable).toBe(false)
    await expect(cinta.iniciar()).rejects.toThrow('no acepta órdenes')
  })
})

describe('cuando no reconoce la cinta', () => {
  it('dice qué canales encontró', async () => {
    const enlace = { nombre: 'X', vistos: ['abc1'], canal: () => null, alCortarse: () => undefined, cerrar: jest.fn() }
    await expect(conectarCinta(enlace)).rejects.toThrow('(canales: abc1)')
    await expect(conectarCinta({ ...enlace, vistos: undefined })).rejects.toThrow('(canales: ninguno)')
  })
})
