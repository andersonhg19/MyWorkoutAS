import { NADA, anillosDe, metasDe } from '../metas'

const METAS = { minutosDia: 20, kcalDia: 100, pasosDia: 2000, kmDia: 2 }
const cuales = (a: ReturnType<typeof anillosDe>) => a.map((x) => x.metrica)

describe('los anillos de un día', () => {
  it('antes de entrenar salen todos, vacíos', () => {
    const a = anillosDe(METAS, NADA)
    expect(cuales(a)).toEqual(['minutos', 'kcal', 'pasos', 'km'])
    expect(a.every((x) => x.parte === 0)).toBe(true)
  })
  it('en la caminadora cada uno va contra su meta y no pasa de lleno', () => {
    const a = anillosDe(METAS, { minutos: 10, kcal: 300, pasos: 1000, km: 1 })
    expect(a.map((x) => x.parte)).toEqual([0.5, 1, 0.5, 0.5])
  })
  it('sin caminadora no pide lo que nadie midió', () => {
    expect(cuales(anillosDe(METAS, { minutos: 30, kcal: 150, pasos: 0, km: 0 }))).toEqual(['minutos', 'kcal'])
    expect(anillosDe({ pasosDia: 4000 }, { minutos: 10, kcal: 0, pasos: 0, km: 0 })).toEqual([
      { metrica: 'minutos', hecho: 10, meta: 20, parte: 0.5 },
    ])
  })
  it('las del servidor pasan a la forma del perfil sin las que no quiere', () => {
    expect(metasDe({ minutos: 20, kcal: null, pasos: 2000, km: 1.5 })).toEqual({
      minutosDia: 20,
      pasosDia: 2000,
      kmDia: 1.5,
    })
    expect(metasDe(undefined)).toEqual({})
  })
})
