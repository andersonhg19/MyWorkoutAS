/* Web Bluetooth: Chrome en la tablet y en Android, Bluefy en el iPhone. Exige HTTPS y que la persona toque un botón. */
import { Canal, Enlace } from './tipos'

const SERVICIOS = [0x1826, 0xfff0, 0xffe0, 0xae00]
const CORTO = /^0000([0-9a-f]{4})-0000-1000-8000-00805f9b34fb$/

export const hayBluetooth = (): boolean => typeof navigator !== 'undefined' && !!navigator.bluetooth

const aBytes = (v: DataView) => new Uint8Array(v.buffer.slice(v.byteOffset, v.byteOffset + v.byteLength))

/** Abre el selector del navegador. Devuelve null si la persona lo cerró sin elegir.
 *  `todos`: muestra cualquier equipo cercano, para cintas que no anuncian su servicio. */
export const elegirCinta = async (todos = false): Promise<BluetoothDevice | null> => {
  try {
    return await navigator.bluetooth.requestDevice(
      todos
        ? { acceptAllDevices: true, optionalServices: SERVICIOS }
        : {
            filters: [{ services: [0x1826] }, { services: [0xfff0] }, { namePrefix: 'FS-' }],
            optionalServices: SERVICIOS,
          },
    )
  } catch (e) {
    if (e instanceof Error && e.name === 'NotFoundError') return null
    throw e
  }
}

export const abrirEnlace = async (equipo: BluetoothDevice): Promise<Enlace> => {
  const gatt = equipo.gatt
  if (!gatt) throw new Error('El equipo no permite conexión')
  const servidor = await gatt.connect()
  const canales = new Map<string, Canal>()
  /* Chrome falla con "GATT operation already in progress" si dos operaciones coinciden: un turno por equipo. */
  let turno: Promise<unknown> = Promise.resolve()
  const enTurno = <T>(f: () => Promise<T>): Promise<T> => {
    const r = turno.then(f)
    turno = r.catch(() => undefined)
    return r
  }
  try {
    for (const s of await servidor.getPrimaryServices()) {
      for (const c of await s.getCharacteristics()) {
        const corto = CORTO.exec(c.uuid)?.[1]
        if (corto && !canales.has(corto)) canales.set(corto, crearCanal(c, enTurno))
      }
    }
  } catch (e) {
    gatt.disconnect()
    throw e
  }
  let alCorte: (() => void) | null = null
  const corte = () => {
    equipo.removeEventListener('gattserverdisconnected', corte)
    alCorte?.()
  }
  equipo.addEventListener('gattserverdisconnected', corte)
  return {
    nombre: equipo.name ?? 'Caminadora',
    canal: (corto) => canales.get(corto) ?? null,
    alCortarse: (o) => {
      alCorte = o
      if (!gatt.connected) o()
    },
    cerrar: () => {
      equipo.removeEventListener('gattserverdisconnected', corte)
      if (gatt.connected) gatt.disconnect()
    },
  }
}

const crearCanal = (c: BluetoothRemoteGATTCharacteristic, enTurno: <T>(f: () => Promise<T>) => Promise<T>): Canal => ({
  leer: () => enTurno(async () => aBytes(await c.readValue())),
  escribir: (bytes) =>
    enTurno(async () => {
      const datos = bytes.slice().buffer
      /* Bluefy y versiones viejas solo tienen writeValue. */
      if (c.properties.write && c.writeValueWithResponse) await c.writeValueWithResponse(datos)
      else if (c.properties.writeWithoutResponse && c.writeValueWithoutResponse)
        await c.writeValueWithoutResponse(datos)
      else await c.writeValue(datos)
    }),
  avisar: (oyente) =>
    enTurno(async () => {
      c.addEventListener('characteristicvaluechanged', () => {
        if (c.value) oyente(aBytes(c.value))
      })
      await c.startNotifications()
    }),
})
