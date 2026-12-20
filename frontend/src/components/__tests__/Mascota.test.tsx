import React from 'react'

import { render } from '@testing-library/react-native'

import { svgPuerta } from '@logica/chadacami'
import { COLORES } from '@tema'

import { Mascota, NOMBRE_MASCOTA, POSES, svgMascota } from '../Mascota'

it('cada pose es un SVG animado, ligero y distinto de las demás', () => {
  const vistos = new Set<string>()
  for (const p of POSES) {
    const svg = svgMascota(p)
    expect(svg).toMatch(/^<svg/)
    expect(svg).toContain('animateTransform')
    expect(svg.length).toBeLessThan(14000)
    vistos.add(svg)
  }
  expect(vistos.size).toBe(POSES.length)
})

it('quieto no lleva animación pero conserva el dibujo', () => {
  for (const p of POSES) {
    const q = svgMascota(p, 1, true)
    expect(q).not.toMatch(/<animate/)
    expect(q).toContain('url(#pelo)')
  }
})

it('el ritmo cambia la velocidad sin romper la pose', () => {
  expect(svgMascota('corre', 2)).not.toBe(svgMascota('corre', 1))
  expect(svgMascota('corre', 99)).toBe(svgMascota('corre', 2.5))
})

it('se viste del color elegido, y sale por la puerta solo si hay movimiento', () => {
  const { rosado, azul } = COLORES
  expect(svgMascota('hola', 1, false, rosado.ropa)).toContain(rosado.ropa.tela)
  expect(svgMascota('hola', 1, false, azul.ropa)).not.toContain(rosado.ropa.tela)
  expect(svgPuerta(azul.ropa, false)).toContain('<animate')
  expect(svgPuerta(azul.ropa, true)).not.toContain('<animate')
})

it('se anuncia con su nombre y la acción, y habla en un globo', () => {
  const r = render(<Mascota pose="come" dice="¡A comer!" />)
  expect(r.getByLabelText(`${NOMBRE_MASCOTA} come una manzana`)).toBeTruthy()
  expect(r.getByText('¡A comer!')).toBeTruthy()
  expect(render(<Mascota pose="anima" quieto />).getByLabelText(`${NOMBRE_MASCOTA} te anima`)).toBeTruthy()
})
