import React from 'react'

import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react-native'

import { DESHACER_MS, ProveedorDeshacer, useDeshacer } from '@contextos/Deshacer'
import { useAccion } from '@hooks/useAccion'

import { Boton } from '../Boton'
import { Cargando } from '../Cargando'
import { CifraViva } from '../CifraViva'
import { FilaEditable } from '../FilaEditable'
import { Contador } from '../Panel'
import { Pestanas } from '../Pestanas'
import { Texto } from '../Texto'
import { Vacio } from '../Vacio'

beforeEach(() => jest.useFakeTimers({ doNotFake: ['setImmediate'] }))
afterEach(() => {
  cleanup()
  jest.useRealTimers()
})
const avanzar = (ms: number) => act(async () => void (await jest.advanceTimersByTimeAsync(ms)))

describe('deshacer', () => {
  const hacer = jest.fn(async () => undefined as unknown)
  const volver = jest.fn()
  const Prueba = () => {
    const pedir = useDeshacer()
    return <Boton texto="Quitar" alTocar={() => pedir({ texto: 'Quitado', hacer, volver })} />
  }
  beforeEach(() => {
    hacer.mockReset().mockResolvedValue(undefined)
    volver.mockReset()
    render(
      <ProveedorDeshacer>
        <Prueba />
      </ProveedorDeshacer>,
    )
    fireEvent.press(screen.getByText('Quitar'))
  })

  it('a los 5 s lo hace de verdad, una sola vez', async () => {
    await avanzar(DESHACER_MS - 100)
    expect(hacer).not.toHaveBeenCalled()
    await avanzar(200)
    expect(hacer).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('Quitado')).toBeNull()
    expect(volver).not.toHaveBeenCalled()
  })

  it('deshecho a tiempo, nunca lo hace', async () => {
    fireEvent.press(screen.getByText('Deshacer'))
    await avanzar(DESHACER_MS * 2)
    expect(hacer).not.toHaveBeenCalled()
    expect(volver).toHaveBeenCalledTimes(1)
  })

  it('otro borrado cumple el anterior', async () => {
    fireEvent.press(screen.getByText('Quitar'))
    await avanzar(0)
    expect(hacer).toHaveBeenCalledTimes(1)
    await avanzar(DESHACER_MS)
    expect(hacer).toHaveBeenCalledTimes(2)
  })

  it('si el servidor falla, lo vuelve a poner y lo dice', async () => {
    hacer.mockRejectedValue(new Error('Sin conexión'))
    await avanzar(DESHACER_MS)
    expect(volver).toHaveBeenCalledTimes(1)
    expect(screen.getByText('Sin conexión')).toBeTruthy()
    fireEvent.press(screen.getByText('Cerrar'))
    expect(screen.queryByText('Sin conexión')).toBeNull()
  })

  it('si la pantalla se desmonta antes, se cumple lo pedido', async () => {
    screen.unmount()
    await Promise.resolve()
    await Promise.resolve()
    expect(hacer).toHaveBeenCalledTimes(1)
  })
})

describe('useAccion', () => {
  it('un segundo toque mientras va en camino no lanza otra; el error se ve y se limpia', async () => {
    const { result } = renderHook(() => useAccion())
    let soltar = () => undefined as void
    const lenta = jest.fn(() => new Promise<void>((r) => (soltar = r)))
    const listo = jest.fn()
    await act(async () => void result.current.hacer(lenta, listo))
    expect(result.current.ocupado).toBe(true)
    await act(async () => expect(await result.current.hacer(lenta)).toBe(false))
    expect(lenta).toHaveBeenCalledTimes(1)
    await act(async () => soltar())
    expect(listo).toHaveBeenCalledTimes(1)
    expect(result.current.ocupado).toBe(false)
    await act(async () => expect(await result.current.hacer(async () => Promise.reject(new Error('No')))).toBe(false))
    expect(result.current.falla).toBe('No')
    act(() => result.current.limpiar())
    expect(result.current.falla).toBeNull()
  })
})

describe('piezas nuevas', () => {
  it('el contador mantenido pulsado sube solo y avisa una vez al soltar', async () => {
    const alCambiar = jest.fn()
    const r = render(<Contador rotulo="Peso" valor={10} unidad="kg" min={0} max={100} paso={1} alCambiar={alCambiar} />)
    const mas = r.getAllByRole('button').pop()!
    fireEvent(mas, 'longPress')
    await avanzar(1500)
    fireEvent(mas, 'pressOut')
    expect(alCambiar).toHaveBeenCalledTimes(1)
    expect(alCambiar.mock.calls[0][0]).toBeGreaterThan(11)
  })

  it('la fila se abre para corregir y tiene su borrado con nombre', () => {
    const borrar = jest.fn()
    render(
      <FilaEditable texto="Lunes" detalle="16 h" nota="cerrada sola" borrar="Borrar el lunes" alBorrar={borrar}>
        {(cerrar) => <Boton texto="Guardar" alTocar={cerrar} />}
      </FilaEditable>,
    )
    expect(screen.queryByText('Guardar')).toBeNull()
    fireEvent.press(screen.getByRole('button', { name: 'Lunes: 16 h' }))
    fireEvent.press(screen.getByText('Guardar'))
    expect(screen.queryByText('Guardar')).toBeNull()
    fireEvent.press(screen.getByRole('button', { name: 'Borrar el lunes' }))
    expect(borrar).toHaveBeenCalledTimes(1)
  })

  it('cargando no parpadea: solo aparece si tarda', async () => {
    render(<Cargando />)
    expect(screen.queryByLabelText('Cargando')).toBeNull()
    await avanzar(300)
    expect(screen.getByLabelText('Cargando')).toBeTruthy()
  })

  it('vacío dice qué falta y da el primer paso', () => {
    const ir = jest.fn()
    render(<Vacio titulo="Aún no hay nada" texto="Empieza hoy" accion={{ texto: 'Empezar', alTocar: ir }} />)
    fireEvent.press(screen.getByText('Empezar'))
    expect(ir).toHaveBeenCalled()
    expect(screen.getByText('Empieza hoy')).toBeTruthy()
  })

  it.each([1, 2] as const)('pestañas de nivel %s: marca la elegida', (nivel) => {
    const elegir = jest.fn()
    const opciones = [
      ['a', 'Ahora'],
      ['b', 'Historial'],
    ] as const
    render(<Pestanas nivel={nivel} opciones={opciones} valor="a" alElegir={elegir} />)
    expect(screen.getByRole('tab', { name: 'Ahora' })).toBeSelected()
    fireEvent.press(screen.getByRole('tab', { name: 'Historial' }))
    expect(elegir).toHaveBeenCalledWith('b')
  })

  it('la cifra termina siempre en su valor exacto', async () => {
    render(<CifraViva valor={1234} formato={(v) => `${Math.round(v)} m`} />)
    await avanzar(3000)
    expect(screen.getByText('1234 m')).toBeTruthy()
  })

  it('un título se anuncia como título y con su nivel', () => {
    render(<Texto nivel={2}>Mi semana</Texto>)
    expect(screen.getByRole('heading', { name: 'Mi semana' })).toBeTruthy()
  })
})
