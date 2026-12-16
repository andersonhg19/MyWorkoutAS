import React from 'react'

import { render } from '@testing-library/react-native'

import { FiguraCuerpo } from '../FiguraCuerpo'
import { Grafica, escala, trazoDe } from '../Grafica'
import { svgMascota } from '../Mascota'

it('la escala deja aire y cabe la meta', () => {
  expect(escala([115, 112], 100)).toEqual({ min: 97, max: 118 })
  expect(escala([80, 80])).toEqual({ min: 79, max: 81 })
  expect(trazoDe([], 0, 1)).toBe('')
  expect(
    trazoDe(
      [
        { fecha: '2026-01-01', valor: 1 },
        { fecha: '2026-01-08', valor: 2 },
      ],
      0,
      3,
    ),
  ).toMatch(/^M44.0 .*L584.0/)
})

it('dibuja la gráfica con un punto, con meta, y la figura con marcas', () => {
  const vacia = render(<Grafica puntos={[]} unidad="kg" descripcion="nada" />)
  expect(vacia.toJSON()).toBeNull()
  const uno = render(<Grafica puntos={[{ fecha: '2026-01-01', valor: 115 }]} unidad="kg" meta={100} descripcion="g" />)
  expect(uno.getByLabelText('g')).toBeTruthy()
  const f = render(
    <FiguraCuerpo
      descripcion="fig"
      marcas={[
        { clave: 'cinturaCm', nombre: 'Cintura', valor: '110 cm', cambio: '−3 cm', sentido: 'baja' },
        { clave: 'brazoCm', nombre: 'Brazo', valor: '38 cm', cambio: '+1 cm', sentido: 'sube' },
        { clave: 'cuelloCm', nombre: 'Cuello' },
      ]}
    />,
  )
  expect(f.getByLabelText('fig')).toBeTruthy()
})

it('la mascota tiene sus cinco poses animadas', () => {
  for (const p of ['hola', 'corre', 'celebra', 'pesa', 'descansa'] as const) {
    const svg = svgMascota(p)
    expect(svg).toMatch(/^<svg/)
    expect(svg).toContain('animateTransform')
  }
  expect(svgMascota('descansa')).toContain('z')
  expect(svgMascota('celebra')).not.toBe(svgMascota('hola'))
})
