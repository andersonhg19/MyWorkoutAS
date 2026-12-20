import type { Cinta, Lectura } from '../../cinta'
import { LECTURA_VACIA } from '../../cinta/tipos'
import { LibroDeCinta, Visto, deLaCinta } from '../contadores'
import type { Tramo } from '../plan'
import { Sesion } from '../sesion'

let ahora = 1_800_000_000_000
const orden = jest.fn(async () => undefined)

/** Una cinta que solo dice lo que se le pide: así se prueba lo que la app hace con sus contadores. */
const armar = (op: { visto?: Visto; tramos?: Tramo[]; inicial?: Partial<Lectura> } = {}) => {
  let oyente: (l: Lectura) => void = () => undefined
  const cinta = {
    ultima: { ...LECTURA_VACIA, ...op.inicial },
    alLeer: (o: typeof oyente) => ((oyente = o), () => undefined),
    alCortarse: () => () => undefined,
    iniciar: orden,
    parar: orden,
    fijar: orden,
  } as unknown as Cinta
  const sesion = new Sesion({ cinta, pesoKg: 80, tramos: op.tramos, visto: op.visto, ahora: () => ahora })
  const leer = (s: number, x: Partial<Lectura> = {}) => {
    ahora += s * 1000
    oyente({ ...LECTURA_VACIA, estado: 'corriendo', velocidad: 5, t: ahora, ...x })
  }
  /** Anda `s` segundos con una lectura por segundo, desde donde iba la máquina. */
  const andar = (desde: number, s: number) => {
    for (let n = 1; n <= s; n++) leer(1, { segundos: desde + n, distanciaM: Math.round((desde + n) * 1.39) })
  }
  return { sesion, leer, andar }
}
beforeEach(() => orden.mockClear())

it('lo de la caminadora manda: con la app dormida 4 min, al volver están los 20 min completos', () => {
  const { sesion, leer, andar } = armar()
  leer(1, { segundos: 0, distanciaM: 0 })
  andar(0, 600)
  leer(240, { segundos: 840, distanciaM: 1168 })
  andar(840, 360)
  expect(sesion.estado.segundos).toBeCloseTo(1200, -1)
  expect(Math.abs(sesion.estado.segundos - 1200)).toBeLessThanOrEqual(2)
  expect(Math.abs(sesion.estado.distanciaM - 1668)).toBeLessThanOrEqual(2)
  expect(sesion.estado.pasos).toBeGreaterThan(2000)
})

it('si la máquina no informa su tiempo, el hueco no se inventa', () => {
  const { sesion, leer } = armar()
  leer(1)
  for (let n = 0; n < 60; n++) leer(1)
  leer(300)
  expect(sesion.estado.segundos).toBeLessThan(66)
})

it('las calorías son las de la máquina, aunque las mande en décimas; una cifra absurda se ignora', () => {
  const con = (kcalPorMin: number) => {
    const { sesion, leer } = armar()
    leer(1, { segundos: 0, kcal: 0 })
    for (let n = 1; n <= 600; n++) leer(1, { segundos: n, kcal: Math.floor((n / 60) * kcalPorMin) })
    return sesion.estado.kcal
  }
  expect(con(6)).toBe(60)
  const propia = con(0)
  expect(propia).toBeGreaterThan(20)
  expect(deLaCinta(600, 55, 5, 3)).toBe(60)
  expect(deLaCinta(90000, 55, 5, 3)).toBeNull()
})

it('la app llega con la banda andando: adopta lo que ya llevaba, pero no lo que contó otro entreno', () => {
  const a = armar()
  const antes = ahora
  a.leer(1, { segundos: 300, distanciaM: 417 })
  a.andar(300, 60)
  expect(Math.round(a.sesion.estado.segundos)).toBe(360)
  expect(a.sesion.inicio.getTime()).toBeLessThan(antes - 290_000)

  const visto = a.sesion.visto()!
  expect(visto.segundos).toBe(360)
  const b = armar({ visto })
  b.leer(10, { segundos: 370, distanciaM: 514 })
  b.andar(370, 50)
  expect(Math.round(b.sesion.estado.segundos)).toBe(60)
})

it('al parar, la máquina vuelve a cero: lo siguiente se suma y no se pierde nada', () => {
  const { sesion, leer, andar } = armar()
  leer(1, { segundos: 0 })
  andar(0, 100)
  leer(1, { estado: 'detenida', velocidad: 0, segundos: 0, distanciaM: 0 })
  leer(30, { estado: 'detenida', velocidad: 0, segundos: 0, distanciaM: 0 })
  /* Aunque la arrancara la máquina: en pausa se puede terminar y guardar. */
  expect(sesion.estado.fase).toBe('pausada')
  andar(0, 50)
  expect(Math.abs(sesion.estado.segundos - 150)).toBeLessThanOrEqual(3)
})

it('un contador que va hacia atrás o salta de golpe no ensucia el total', () => {
  const l = new LibroDeCinta()
  const x = (segundos: number) => ({ ...LECTURA_VACIA, velocidad: 5, segundos })
  l.leer({ ...x(0), velocidad: 0 }, 0)
  l.leer(x(1200), 1000)
  l.leer(x(1199), 2000)
  l.leer(x(1198), 3000)
  expect(l.total.segundos).toBe(0)
  expect(new LibroDeCinta().ultimo(0)).toBeNull()
})

it('al volver de otra app el plan no sube la velocidad solo, pero sí la baja', () => {
  const tramo = (desde: number, velocidad: number): Tramo => ({
    desde,
    hasta: desde + 60,
    velocidad,
    inclinacion: 0,
    intencion: 'caminar',
    continua: false,
  })
  const fijar = orden as unknown as jest.Mock
  const sube = armar({ tramos: [tramo(0, 5), tramo(60, 7), tramo(120, 5)] })
  sube.leer(1, { segundos: 0 })
  sube.andar(0, 50)
  sube.leer(30, { segundos: 80 })
  expect(fijar).not.toHaveBeenCalled()
  expect(sube.sesion.estado).toMatchObject({ tramo: 1, aMano: true })
  sube.leer(1, { segundos: 81 })
  expect(fijar).not.toHaveBeenCalled()

  const baja = armar({ tramos: [tramo(0, 5), tramo(60, 3)] })
  baja.leer(1, { segundos: 0 })
  baja.andar(0, 50)
  baja.leer(30, { segundos: 80 })
  expect(fijar).toHaveBeenCalledWith({ velocidad: 3, inclinacion: 0 })
})
