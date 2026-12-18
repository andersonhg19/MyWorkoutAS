import { guardarRecordado, leerRecordado, olvidarTodo } from '../recordar'

afterEach(olvidarTodo)

it('devuelve lo inicial si nunca se eligió nada', () => {
  expect(leerRecordado('x', { a: 1 })).toEqual({ a: 1 })
})

it('recuerda lo elegido y lo olvida al cambiar de persona', () => {
  guardarRecordado('planes.filtros', { nivel: 'principiante' })
  expect(leerRecordado('planes.filtros', {})).toEqual({ nivel: 'principiante' })
  olvidarTodo()
  expect(leerRecordado('planes.filtros', { nivel: 'todos' })).toEqual({ nivel: 'todos' })
})

it('si lo guardado está dañado, usa lo inicial', () => {
  if (typeof window === 'undefined' || !window.sessionStorage) return
  window.sessionStorage.setItem('mwas.recordar.roto', '{no es json')
  expect(leerRecordado('roto', 7)).toBe(7)
})
