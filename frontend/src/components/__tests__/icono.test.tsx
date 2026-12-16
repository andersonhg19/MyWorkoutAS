import React from 'react'

import { act, fireEvent, render, screen } from '@testing-library/react-native'

import { PantallaIcono } from '../../screens/perfil/Icono'
import { enlaceBluefy, recibirAviso, sePuedeInstalar, sistema } from '../../utils/instalar'

const volver = { texto: 'Perfil', ir: jest.fn() }

describe('ícono en la pantalla de inicio', () => {
  it('reconoce el sistema por el navegador', () => {
    expect(sistema('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)')).toBe('iphone')
    expect(sistema('Mozilla/5.0 (Linux; Android 14; SM-X200)')).toBe('android')
    expect(sistema('Mozilla/5.0 (Windows NT 10.0)')).toBe('otro')
  })

  it('el enlace abre la app en Bluefy, con la dirección codificada', () => {
    expect(enlaceBluefy('https://casa.ejemplo:7060')).toBe('bluefy://open?url=https%3A%2F%2Fcasa.ejemplo%3A7060%2F')
  })

  it('iPhone: guía de 4 pasos con el enlace para copiar', () => {
    render(<PantallaIcono volver={volver} de="iphone" />)
    expect(screen.getByText('Copia el enlace del ícono')).toBeTruthy()
    expect(screen.getByText(/^bluefy:\/\/open\?url=/)).toBeTruthy()
    expect(screen.getByText('En Bluefy, pantalla completa')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Copiar enlace' })).toBeTruthy()
  })

  it('Android: sin aviso de Chrome muestra el menú; con aviso, un botón que instala', async () => {
    render(<PantallaIcono volver={volver} de="android" />)
    expect(screen.getByText('En Chrome')).toBeTruthy()
    expect(sePuedeInstalar()).toBe(false)
    const prompt = jest.fn(async () => undefined)
    const aviso = {
      preventDefault: jest.fn(),
      prompt,
      userChoice: Promise.resolve({ outcome: 'accepted' as const }),
    } as unknown as Event
    await act(async () => recibirAviso(aviso))
    expect(aviso.preventDefault).toHaveBeenCalled()
    expect(sePuedeInstalar()).toBe(true)
    await act(async () => void fireEvent.press(screen.getByRole('button', { name: 'Instalar MyWorkoutAS' })))
    expect(prompt).toHaveBeenCalled()
    expect(screen.getByText(/Ya está en tu pantalla de inicio/)).toBeTruthy()
    expect(sePuedeInstalar()).toBe(false)
  })

  it('en el computador muestra las dos guías plegadas', () => {
    render(<PantallaIcono volver={volver} de="otro" />)
    expect(screen.queryByText('Copia el enlace del ícono')).toBeNull()
    fireEvent.press(screen.getByRole('button', { name: 'iPhone' }))
    expect(screen.getByText('Copia el enlace del ícono')).toBeTruthy()
    fireEvent.press(screen.getByRole('button', { name: 'Android' }))
    expect(screen.getByText('En Chrome')).toBeTruthy()
  })
})
