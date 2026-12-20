import { callar, decir, pitar, ponerSonido } from '../dispositivo'

/* La música de otras apps es de la persona: aquí se vigila que la app no abra el sonido del teléfono sin permiso. */
const abrir = jest.fn()
const cerrar = jest.fn(() => Promise.resolve())
const hablar = jest.fn()
const cortar = jest.fn()
const vibrar = jest.fn()
let acabar: () => void = () => undefined
const mundo = globalThis as unknown as Record<string, unknown>
const antes = { ...mundo }

beforeEach(() => {
  jest.clearAllMocks()
  mundo.AudioContext = class {
    currentTime = 0
    destination = {}
    close = cerrar
    constructor() {
      abrir()
    }
    createGain = () => ({ gain: { value: 0 }, connect: (x: unknown) => x })
    createOscillator = () => {
      const o = {
        frequency: { value: 0 },
        connect: (x: unknown) => x,
        start: jest.fn(),
        stop: jest.fn(),
        onended: () => undefined,
      }
      acabar = () => o.onended()
      return o
    }
  }
  mundo.SpeechSynthesisUtterance = class {}
  mundo.window = { ...(antes.window as object), speechSynthesis: { speak: hablar, cancel: cortar } }
  mundo.document = { visibilityState: 'visible' }
  Object.defineProperty(globalThis, 'navigator', { value: { vibrate: vibrar }, configurable: true })
  ponerSonido(false)
  jest.clearAllMocks()
})
afterAll(() => {
  mundo.window = antes.window
  mundo.document = antes.document
})

it('de fábrica no abre el audio ni la voz ni al callar: solo vibra', () => {
  pitar()
  pitar(true)
  decir('Cambio de ritmo')
  callar()
  expect(vibrar).toHaveBeenCalledTimes(2)
  for (const f of [abrir, hablar, cortar]) expect(f).not.toHaveBeenCalled()
})

it('encendido suena, y suelta el canal apenas termina', () => {
  ponerSonido(true)
  pitar()
  expect(abrir).toHaveBeenCalledTimes(1)
  acabar()
  expect(cerrar).toHaveBeenCalledTimes(1)
  decir('Hola')
  expect(hablar).toHaveBeenCalledTimes(1)
})

it('en segundo plano nunca, ni encendido', () => {
  ponerSonido(true)
  mundo.document = { visibilityState: 'hidden' }
  pitar(true)
  decir('Hola', true)
  for (const f of [abrir, hablar, vibrar]) expect(f).not.toHaveBeenCalled()
})

it('lo que la persona pide leer se lee aunque el sonido esté apagado, y apagarlo lo corta', () => {
  decir('Sentadilla', true)
  expect(hablar).toHaveBeenCalledTimes(1)
  cortar.mockClear()
  ponerSonido(false)
  expect(cortar).toHaveBeenCalledTimes(1)
})
