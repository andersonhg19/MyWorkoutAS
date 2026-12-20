import React from 'react'

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react-native'

import App from '../../../App'
import { leerPulso } from '../../sensores/pulso'
import { CLARO, Colores, OSCURO } from '../../theme'
import { trazo } from '../Silueta'

jest.mock('expo-font', () => ({ useFonts: () => [true, null] }))

/* Jest corre en modo nativo: lo mínimo del navegador que usa la consola. */
const navegador = { addEventListener: jest.fn(), removeEventListener: jest.fn() }
Object.assign(globalThis, { document: { ...navegador, visibilityState: 'visible' } })
Object.assign(window, navegador)

const avanzar = (ms: number) => act(async () => void (await jest.advanceTimersByTimeAsync(ms)))
const tocar = async (nombre: string | RegExp) => {
  fireEvent.press(screen.getByRole('button', { name: nombre }))
  await avanzar(50)
}

const luz = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contraste = (a: string, b: string) => {
  const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m)
  return (x + 0.05) / (y + 0.05)
}

describe.each<[string, Colores]>([
  ['claro', CLARO],
  ['oscuro', OSCURO],
])('contraste AA en tema %s', (_, c) => {
  it.each([
    [c.tinta, c.fondo],
    [c.tinta, c.hundido],
    [c.tinta2, c.fondo],
    [c.tinta2, c.superficie],
    [c.aviso, c.superficie],
    [c.recuperar, c.fondo],
    [c.accion, c.superficie],
    [c.sobreAccion, c.accion],
    [c.sobreStop, c.stop],
    [c.error, c.superficie],
    [c.aviso, c.fondo],
    [c.recuperar, c.superficie],
  ])('%s sobre %s', (texto, fondo) => expect(contraste(texto, fondo)).toBeGreaterThanOrEqual(4.5))
})

describe('piezas', () => {
  it('lee el pulso en 8 y 16 bits y descarta el cero', () => {
    expect(leerPulso(Uint8Array.from([0, 128]))).toBe(128)
    expect(leerPulso(Uint8Array.from([1, 10, 1]))).toBe(266)
    expect(leerPulso(Uint8Array.from([0, 0]))).toBeNull()
    expect(leerPulso(Uint8Array.from([1, 10]))).toBeNull()
  })
  it('dibuja la silueta cerrada y sin datos no dibuja', () => {
    expect(trazo([{ s: 0, esfuerzo: 10 }], 60)).toBe('M0 100V53.0H1000.0V100Z')
    expect(trazo([], 60)).toBe('')
  })
})

describe('recorrido completo con la cinta de prueba', () => {
  /* `setImmediate` real: si es falso, React se queda girando al cerrar la prueba en Node 22. */
  beforeEach(() => jest.useFakeTimers({ doNotFake: ['setImmediate'] }))
  afterEach(() => {
    cleanup()
    jest.useRealTimers()
  })

  it('conecta, entrena, para y guarda', async () => {
    render(<App />)
    await avanzar(100)
    await tocar('Entrenar sin cuenta')
    await tocar(/^Opciones de conexión/)
    await tocar('Probar sin cinta')
    await avanzar(1000)
    await tocar('Entreno libre')
    await tocar('Empezar entreno libre')
    expect(screen.getByRole('button', { name: /STOP/ })).toBeTruthy()
    await tocar('Empezar')
    await avanzar(12000)
    await tocar('Subir velocidad')
    await avanzar(4000)
    expect(screen.getAllByText('3.5').length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: /STOP/ })).toBeTruthy()
    fireEvent(screen.getByRole('button', { name: /STOP/ }), 'pressIn')
    await avanzar(100)
    expect(screen.getByText('Deteniendo…')).toBeTruthy()
    await avanzar(6000)
    expect(screen.getByText('Banda detenida')).toBeTruthy()
    await tocar('Terminar')
    await avanzar(500)
    expect(screen.getByText('Buen recorrido')).toBeTruthy()
    expect(screen.getByText('Guardado en este dispositivo')).toBeTruthy()
  })
})
