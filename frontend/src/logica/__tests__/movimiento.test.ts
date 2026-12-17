import { BIBLIOTECA, fotosDe } from '../../fuerza'
import { RUTINAS } from '../../rutinas'
import { MOVIMIENTOS, cuadrosDe, estructuraDe, movimientoDe, svgMovimiento } from '../movimiento'

describe('animaciones de movimiento', () => {
  it('cada animación tiene cuadros con la misma forma, para poder interpolar', () => {
    for (const id of MOVIMIENTOS) {
      expect(cuadrosDe(id)).toBeGreaterThanOrEqual(2)
      expect(new Set(estructuraDe(id)).size).toBe(1)
    }
  })
  it('el SVG anima en bucle y quieto no anima', () => {
    const svg = svgMovimiento('flexion')
    expect(svg).toContain('<animate')
    expect(svg).toContain('repeatCount="indefinite"')
    expect(svg).toContain('gradientUnits="userSpaceOnUse"')
    expect(svgMovimiento('flexion', true)).not.toContain('<animate')
    expect(svgMovimiento('remo')).toContain('#E9E7F5')
    expect(svgMovimiento('remo_banda')).toContain('#2EC7E6')
    expect(svgMovimiento('rueda')).toContain('r="9"')
    expect(svgMovimiento('flexion_pared')).toContain('x="166"')
  })
  it('elige por nombre, sin importar tildes, y lo desconocido respira', () => {
    expect(movimientoDe('Flexión con rodillas')).toBe('flexion_rodillas')
    expect(movimientoDe('Flexión en la pared')).toBe('flexion_pared')
    expect(movimientoDe('Remo con banda sentado · 1/2')).toBe('remo_banda')
    expect(movimientoDe('Remo a una mano · 2/3')).toBe('remo')
    expect(movimientoDe('Extensión de tríceps con banda')).toBe('curl')
    expect(movimientoDe('Patada de tríceps')).toBe('patada_triceps')
    expect(movimientoDe('Plancha lateral')).toBe('plancha_lateral')
    expect(movimientoDe('Abdominal inverso')).toBe('abdominal_inverso')
    expect(movimientoDe('Descansa')).toBe('respira')
    expect(movimientoDe('')).toBe('respira')
  })
  it('todo ejercicio sin foto y todo paso de trabajo de las rutinas tiene una animación propia', () => {
    const sinPropia = [
      ...BIBLIOTECA.filter((e) => !fotosDe(e.id)).map((e) => e.nombre),
      ...RUTINAS.flatMap((r) => r.pasos.filter((p) => p.tipo === 'trabajo').map((p) => p.nombre)),
    ].filter((n) => movimientoDe(n) === 'respira' && !/descansa|respira/i.test(n))
    expect(sinPropia).toEqual([])
  })
})
