import { abrirEnlace, cortoDe, elegirCinta } from '../enlaceWeb'

const pedir = jest.fn()
beforeEach(() => {
  pedir.mockReset()
  Object.defineProperty(globalThis, 'navigator', { value: { bluetooth: { requestDevice: pedir } }, configurable: true })
})

describe('elegir la cinta', () => {
  it('primero filtra por los servicios de cinta con su identificador largo', async () => {
    pedir.mockResolvedValue({ name: 'FS-1' })
    await expect(elegirCinta()).resolves.toEqual({ name: 'FS-1' })
    expect(pedir.mock.calls[0][0].filters[0].services[0]).toBe('00001826-0000-1000-8000-00805f9b34fb')
  })
  it('si la persona cierra la lista no es un error', async () => {
    pedir.mockRejectedValue(Object.assign(new Error('User cancelled'), { name: 'NotFoundError' }))
    await expect(elegirCinta()).resolves.toBeNull()
    await expect(elegirCinta(true)).resolves.toBeNull()
  })
  it('si el navegador rechaza los filtros, prueba con todos los equipos', async () => {
    pedir.mockRejectedValueOnce({ name: 'TypeError', message: 'bad filter' }).mockResolvedValueOnce({ name: 'X' })
    await expect(elegirCinta()).resolves.toEqual({ name: 'X' })
    expect(pedir.mock.calls[1][0].acceptAllDevices).toBe(true)
  })
  it('si también falla, dice las dos causas; cancelar en el segundo intento no es error', async () => {
    pedir.mockRejectedValueOnce('uno').mockRejectedValueOnce({ name: 'SecurityError', message: 'dos' })
    await expect(elegirCinta()).rejects.toThrow('Bluetooth: SecurityError: dos (antes: uno)')
    pedir.mockRejectedValueOnce('uno').mockRejectedValueOnce({ name: 'NotFoundError' })
    await expect(elegirCinta()).resolves.toBeNull()
    pedir.mockRejectedValueOnce({ name: 'NetworkError', message: 'apagado' })
    await expect(elegirCinta(true)).rejects.toThrow('Bluetooth: NetworkError: apagado')
  })
})

const caracteristica = (uuid: string) => ({
  uuid,
  properties: { write: true, notify: true },
  readValue: jest.fn(),
  writeValue: jest.fn(),
  startNotifications: jest.fn(),
  addEventListener: jest.fn(),
})
const equipoCon = (servicios: string[][], listaFalla = false) => {
  const svc = servicios.map((cs) => ({ getCharacteristics: async () => cs.map(caracteristica) }))
  const gatt = {
    connected: true,
    disconnect: jest.fn(),
    connect: async () => ({
      getPrimaryServices: async () => {
        if (listaFalla) throw new Error('no')
        return svc
      },
      getPrimaryService: async (u: string) => {
        if (u.startsWith('0000fff0')) return svc[0]
        throw new Error('no está')
      },
    }),
  }
  return { name: 'FS-A1', gatt, addEventListener: jest.fn(), removeEventListener: jest.fn() }
}

describe('abrir el enlace', () => {
  it('entiende los identificadores en mayúsculas de Bluefy', async () => {
    const e = await abrirEnlace(
      equipoCon([['0000FFF1-0000-1000-8000-00805F9B34FB', '0000FFF2-0000-1000-8000-00805F9B34FB']]) as never,
    )
    expect(e.canal('fff1')).not.toBeNull()
    expect(e.canal('fff2')).not.toBeNull()
    expect(e.vistos).toEqual(['fff1', 'fff2'])
  })
  it('si no da la lista, pide los servicios uno por uno', async () => {
    const e = await abrirEnlace(equipoCon([['0000fff1-0000-1000-8000-00805f9b34fb', 'abc']], true) as never)
    expect(e.canal('fff1')).not.toBeNull()
    expect(e.vistos).toEqual(['fff1', 'abc'])
  })
})

describe('identificadores de Bluefy', () => {
  it('entiende la forma larga, la de 8 y la de 4, en mayúsculas o minúsculas', () => {
    expect(cortoDe('0000FFF1-0000-1000-8000-00805F9B34FB')).toBe('fff1')
    expect(cortoDe('0000FFF2')).toBe('fff2')
    expect(cortoDe('FFF1')).toBe('fff1')
    expect(cortoDe('2ACD')).toBe('2acd')
    expect(cortoDe(undefined)).toBeNull()
    expect(cortoDe('6e400001-b5a3-f393-e0a9-e50e24dcca9e')).toBeNull()
  })
})
