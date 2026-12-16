/* Web Bluetooth: Chrome en la tablet y en Android, Bluefy en el iPhone. Exige HTTPS y que la persona toque un botón. */
import { textoDeError } from '@logica/errores'

import { anotarCinta, anotarLlegada, hex, reiniciarBitacora } from './bitacora'
import { Canal, Enlace } from './tipos'

/* Con el identificador largo: Bluefy no siempre entiende los números cortos. */
const largo = (n: number) => `0000${n.toString(16).padStart(4, '0')}-0000-1000-8000-00805f9b34fb`
const SERVICIOS = [0x1826, 0xfff0, 0xffe0, 0xae00, 0xfee7, 0xffd0, 0x180a].map(largo)
const CORTO = /^(?:0000)?([0-9a-f]{4})(?:-0000-1000-8000-00805f9b34fb)?$/

/** Chrome da el identificador largo; Bluefy (iOS) puede dar "FFF1" o "0000FFF1". Todos quedan en "fff1". */
export const cortoDe = (uuid?: string): string | null => CORTO.exec((uuid ?? '').toLowerCase())?.[1] ?? null

export const hayBluetooth = (): boolean => typeof navigator !== 'undefined' && !!navigator.bluetooth

const aBytes = (v: DataView) => new Uint8Array(v.buffer.slice(v.byteOffset, v.byteOffset + v.byteLength))

/** Abre el selector del navegador. Devuelve null si la persona lo cerró sin elegir.
 *  `todos`: muestra cualquier equipo cercano, para cintas que no anuncian su servicio. */
const cerroSinElegir = (e: unknown) => {
  const t = textoDeError(e)
  return /NotFoundError|cancel/i.test(t)
}

/** Abre el selector del navegador. Devuelve null si la persona lo cerró sin elegir.
 *  `todos`: muestra cualquier equipo cercano, para cintas que no anuncian su servicio.
 *  Si el navegador rechaza los filtros, prueba solo con la lista completa. */
export const elegirCinta = async (todos = false): Promise<BluetoothDevice | null> => {
  const completa = { acceptAllDevices: true, optionalServices: SERVICIOS }
  try {
    return await navigator.bluetooth.requestDevice(
      todos
        ? completa
        : {
            filters: [{ services: [SERVICIOS[0]] }, { services: [SERVICIOS[1]] }, { namePrefix: 'FS-' }],
            optionalServices: SERVICIOS,
          },
    )
  } catch (e) {
    if (cerroSinElegir(e)) return null
    if (todos) throw new Error(`Bluetooth: ${textoDeError(e)}`)
    try {
      return await navigator.bluetooth.requestDevice(completa)
    } catch (e2) {
      if (cerroSinElegir(e2)) return null
      throw new Error(`Bluetooth: ${textoDeError(e2)} (antes: ${textoDeError(e)})`)
    }
  }
}

export const abrirEnlace = async (equipo: BluetoothDevice): Promise<Enlace> => {
  const gatt = equipo.gatt
  if (!gatt) throw new Error('El equipo no permite conexión')
  reiniciarBitacora()
  anotarCinta(`conectando a ${equipo.name ?? '?'}`)
  const servidor = await gatt.connect()
  const canales = new Map<string, Canal>()
  /* Chrome falla con "GATT operation already in progress" si dos operaciones coinciden: un turno por equipo. */
  let turno: Promise<unknown> = Promise.resolve()
  const enTurno = <T>(f: () => Promise<T>): Promise<T> => {
    const r = turno.then(f)
    turno = r.catch(() => undefined)
    return r
  }
  const vistos: string[] = []
  const leerServicio = async (s: BluetoothRemoteGATTService) => {
    for (const c of await s.getCharacteristics()) {
      /* Bluefy los da en mayúsculas; Chrome, en minúsculas. */
      const corto = cortoDe(c.uuid)
      vistos.push(corto ?? c.uuid.toLowerCase())
      anotarCinta(`canal ${corto ?? c.uuid} [${propiedades(c)}]`)
      if (corto && !canales.has(corto)) canales.set(corto, crearCanal(c, enTurno, corto))
    }
  }
  try {
    let servicios: BluetoothRemoteGATTService[] = []
    try {
      servicios = await servidor.getPrimaryServices()
    } catch {
      /* Algunos navegadores solo entregan los servicios pedidos uno por uno. */
    }
    if (!servicios.length) {
      for (const uuid of SERVICIOS) {
        const s = await servidor.getPrimaryService(uuid).catch(() => null)
        if (s) servicios.push(s)
      }
    }
    for (const s of servicios) {
      await leerServicio(s).catch((x) => vistos.push(`(${textoDeError(x)})`))
    }
  } catch (e) {
    gatt.disconnect()
    throw e
  }
  let alCorte: (() => void) | null = null
  const corte = () => {
    anotarCinta('la cinta cortó la conexión')
    equipo.removeEventListener('gattserverdisconnected', corte)
    alCorte?.()
  }
  equipo.addEventListener('gattserverdisconnected', corte)
  return {
    nombre: equipo.name ?? 'Caminadora',
    vistos,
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

const propiedades = (c: BluetoothRemoteGATTCharacteristic) =>
  (['read', 'write', 'writeWithoutResponse', 'notify', 'indicate'] as const).filter((k) => c.properties?.[k]).join('+')

const crearCanal = (
  c: BluetoothRemoteGATTCharacteristic,
  enTurno: <T>(f: () => Promise<T>) => Promise<T>,
  nombre: string,
): Canal => ({
  leer: () => enTurno(async () => aBytes(await c.readValue())),
  escribir: (bytes) =>
    enTurno(async () => {
      const datos = bytes.slice().buffer
      /* Bluefy y versiones viejas solo tienen writeValue. */
      const modo =
        c.properties.write && typeof c.writeValueWithResponse === 'function'
          ? 'con respuesta'
          : c.properties.writeWithoutResponse && typeof c.writeValueWithoutResponse === 'function'
            ? 'sin respuesta'
            : 'writeValue'
      anotarCinta(`-> ${nombre} ${hex(bytes)} (${modo})`)
      try {
        if (modo === 'con respuesta') await c.writeValueWithResponse(datos)
        else if (modo === 'sin respuesta') await c.writeValueWithoutResponse(datos)
        else await c.writeValue(datos)
      } catch (e) {
        anotarCinta(`!! ${nombre} escribir: ${textoDeError(e)}`)
        throw e
      }
    }),
  avisar: (oyente) =>
    enTurno(async () => {
      c.addEventListener('characteristicvaluechanged', () => {
        if (!c.value) return
        const b = aBytes(c.value)
        anotarLlegada(nombre, b)
        oyente(b)
      })
      try {
        await c.startNotifications()
        anotarCinta(`ok ${nombre} avisos activos`)
      } catch (e) {
        anotarCinta(`!! ${nombre} avisos: ${textoDeError(e)}`)
        throw e
      }
    }),
})
