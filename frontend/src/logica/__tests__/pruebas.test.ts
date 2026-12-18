import {
  MAX_BATERIAS,
  anotarBateria,
  cinturaAltura,
  diasParaLaProxima,
  leerBaterias,
  quitarBateria,
  resumenPrueba,
} from '../pruebas'

describe('batería de pruebas', () => {
  it('una por día, más nuevas primero, sin vacías y con tope', () => {
    let l = anotarBateria([], { fecha: '2026-01-01', v: { flexiones: 10 } })
    l = anotarBateria(l, { fecha: '2026-01-29', v: { flexiones: 14, plancha: 60 } })
    l = anotarBateria(l, { fecha: '2026-01-29', v: { flexiones: 15 } })
    expect(l.map((b) => b.fecha)).toEqual(['2026-01-29', '2026-01-01'])
    expect(l[0].v).toEqual({ flexiones: 15 })
    expect(anotarBateria(l, { fecha: '2026-02-01', v: {} })).toBe(l)
    expect(anotarBateria(l, { fecha: '2026-02-01', v: { plancha: NaN } })).toBe(l)
    let muchas = l
    for (let i = 1; i <= 20; i++) {
      const fecha = new Date(Date.UTC(2027, 0, i * 3)).toISOString().slice(0, 10)
      muchas = anotarBateria(muchas, { fecha, v: { flexiones: i } })
    }
    expect(muchas).toHaveLength(MAX_BATERIAS)
    expect(muchas[0].v.flexiones).toBe(20)
    expect(quitarBateria(l, '2026-01-01').map((b) => b.fecha)).toEqual(['2026-01-29'])
  })

  it('el resumen respeta si más es mejor o peor', () => {
    const l = [
      { fecha: '2026-02-26', v: { flexiones: 18, milla: 16.5, cintura: 98 } },
      { fecha: '2026-01-29', v: { flexiones: 20 } },
      { fecha: '2026-01-01', v: { flexiones: 12, milla: 18, cintura: 102 } },
    ]
    expect(resumenPrueba(l, 'flexiones')).toEqual({ ultima: 18, primera: 12, mejor: 20, cambio: 6, mejoro: true })
    expect(resumenPrueba(l, 'milla')).toMatchObject({ mejor: 16.5, cambio: -1.5, mejoro: true })
    expect(resumenPrueba(l, 'cintura').mejoro).toBe(true)
    expect(resumenPrueba(l, 'plancha')).toEqual({})
    expect(resumenPrueba([l[1]], 'flexiones')).toEqual({ ultima: 20, primera: 20, mejor: 20 })
  })

  it('cada 4 semanas, y cintura/altura con los cortes de NICE', () => {
    expect(diasParaLaProxima([], '2026-01-01')).toBeNull()
    expect(diasParaLaProxima([{ fecha: '2026-01-01', v: {} }], '2026-01-11')).toBe(18)
    expect(diasParaLaProxima([{ fecha: '2026-01-01', v: {} }], '2026-02-05')).toBe(-7)
    expect(cinturaAltura(80, 170)).toEqual({ r: 0.47, nivel: 'sano' })
    expect(cinturaAltura(95, 170).nivel).toBe('aumentado')
    expect(cinturaAltura(110, 170).nivel).toBe('alto')
  })

  it('lee lo guardado aunque venga roto', () => {
    expect(leerBaterias(undefined)).toEqual([])
    expect(leerBaterias([null, 3, { fecha: 1 }, { fecha: '2026-01-01', v: { flexiones: 3 } }])).toEqual([
      { fecha: '2026-01-01', v: { flexiones: 3 } },
    ])
  })
})
