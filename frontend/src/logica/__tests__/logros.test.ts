import type { SesionServidor } from '@servicios/casa'

import { corto, logrosDe, medallasDe, medallasNuevas, proxima, valoresDe } from '../logros'

const s = (km: number, kcal: number) => ({ distanciaM: km * 1000, kcal }) as SesionServidor

describe('logros', () => {
  it('cuenta entrenos, km, kcal, ayunos completos y peso bajado', () => {
    const v = valoresDe({
      sesiones: Array.from({ length: 12 }, () => s(3, 200)),
      ayunos: [
        { id: 'a', protocolo: '16:8', metaHoras: 16, inicio: '2026-12-01T20:00:00Z', fin: '2026-12-02T13:00:00Z' },
        { id: 'b', protocolo: '16:8', metaHoras: 16, inicio: '2026-12-03T20:00:00Z', fin: '2026-12-04T08:00:00Z' },
        { id: 'c', protocolo: '14:10', metaHoras: 14, inicio: '2026-12-05T20:00:00Z', fin: null },
      ],
      medidas: [{ fecha: '2026-12-10', pesoKg: 96.4 }, { fecha: '2026-11-01', pesoKg: 100 }, { fecha: '2026-11-15' }],
    })
    expect(v).toMatchObject({ entrenos: 12, km: 36, kcal: 2400, ayunos: 1, peso: 3, racha: 0 })
  })

  it('marca el escalón logrado, el siguiente y el avance', () => {
    const l = logrosDe({ sesiones: Array.from({ length: 12 }, () => s(3, 200)) })
    const entrenos = l.find((x) => x.familia.id === 'entrenos')!
    expect(entrenos).toMatchObject({ logrado: 10, siguiente: 25 })
    expect(entrenos.parte).toBeCloseTo(2 / 15)
    const peso = l.find((x) => x.familia.id === 'peso')!
    expect(peso).toMatchObject({ logrado: null, siguiente: 1, parte: 0 })
    expect(medallasDe(l)).toBe(2 + 2 + 1)
    const todo = logrosDe({ sesiones: Array.from({ length: 250 }, () => s(3, 300)) })
    expect(todo[0]).toMatchObject({ logrado: 200, siguiente: null, parte: 1 })
  })

  it('sabe cuáles son nuevas y cuál está más cerca', () => {
    const con = (n: number) => ({ sesiones: Array.from({ length: n }, () => s(1, 10)) })
    expect(medallasNuevas(con(9), con(9))).toEqual([])
    expect(medallasNuevas(con(9), con(10)).map((l) => [l.familia.id, l.logrado])).toContainEqual(['entrenos', 10])
    expect(proxima({ sesiones: [] })).toBeUndefined()
    const p = proxima(con(9))!
    expect(p.parte).toBe(Math.max(...logrosDe(con(9)).map((l) => (l.siguiente === null ? 0 : l.parte))))
  })

  it('acorta los miles', () => {
    expect([corto(500), corto(1000), corto(2500), corto(25000)]).toEqual(['500', '1 k', '2.5 k', '25 k'])
  })
})
