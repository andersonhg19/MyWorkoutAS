import { anotarRuta, esVolver } from '../useRuta'

it('lista → detalle → volver no apila otra entrada: el atrás del teléfono no da vueltas', () => {
  const p = ['planes']
  expect(anotarRuta(p, 'planes/primeros-pasos')).toBe('nueva')
  expect(esVolver(p, 'planes')).toBe(true)
  expect(anotarRuta(p, 'planes')).toBe('atras')
  expect(p).toEqual(['planes'])
  expect(anotarRuta(p, 'planes')).toBe('igual')
})

it('ir a una pantalla que no es la anterior sí apila', () => {
  const p = ['hoy', 'planes/x']
  expect(esVolver(p, 'cuerpo')).toBe(false)
  expect(anotarRuta(p, 'cuerpo')).toBe('nueva')
  expect(p).toEqual(['hoy', 'planes/x', 'cuerpo'])
  expect(esVolver(['hoy'], 'hoy')).toBe(false)
})
