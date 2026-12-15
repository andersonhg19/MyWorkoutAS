/* Pulso por el servicio estándar 0x180D: Xiaomi Band 10 en modo difusión, bandas de pecho, HeartCast. */
export const leerPulso = (b: Uint8Array): number | null => {
  if (b.length < 2) return null
  const largo = (b[0] & 1) !== 0
  if (largo && b.length < 3) return null
  const v = largo ? b[1] | (b[2] << 8) : b[1]
  return v > 0 ? v : null
}

export interface SensorPulso {
  nombre: string
  desconectar(): void
}

export const conectarPulso = async (
  alLatir: (ppm: number) => void,
  alCortarse: () => void,
): Promise<SensorPulso | null> => {
  let equipo: BluetoothDevice
  try {
    equipo = await navigator.bluetooth.requestDevice({ filters: [{ services: [0x180d] }] })
  } catch (e) {
    if (e instanceof Error && e.name === 'NotFoundError') return null
    throw e
  }
  const servidor = await equipo.gatt?.connect()
  const servicio = await servidor?.getPrimaryService(0x180d)
  const c = await servicio?.getCharacteristic(0x2a37)
  if (!c) throw new Error('Este equipo no comparte el pulso')
  c.addEventListener('characteristicvaluechanged', () => {
    const v = c.value
    const ppm = v ? leerPulso(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)) : null
    if (ppm !== null) alLatir(ppm)
  })
  equipo.addEventListener('gattserverdisconnected', alCortarse)
  await c.startNotifications()
  return {
    nombre: equipo.name ?? 'Sensor de pulso',
    desconectar: () => {
      equipo.removeEventListener('gattserverdisconnected', alCortarse)
      equipo.gatt?.disconnect()
    },
  }
}
