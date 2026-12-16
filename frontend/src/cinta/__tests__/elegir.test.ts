import { elegirCinta } from '../enlaceWeb'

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
