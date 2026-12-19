import type { Ayuno, Comida } from '@servicios/casa'

import { comidaAbierta, estadoAyuno, minutosDeComida, pausaHasta } from '../ayuno'

const H = 3_600_000
const T0 = Date.parse('2026-03-02T13:00:00Z')
const iso = (ms: number) => new Date(ms).toISOString()
const comida = (inicio: number, fin: number | null, extra: Partial<Comida> = {}): Comida => ({
  id: 'c',
  tipo: 'comida',
  momento: iso(inicio),
  fin: fin === null ? null : iso(fin),
  ...extra,
})

describe('Voy a comer y Terminé de comer', () => {
  it('con una comida abierta está comiendo, aunque haya historial', () => {
    const e = estadoAyuno({ activo: null, historial: [], comidas: [comida(T0, null)] }, T0 + 20 * 60_000)
    expect(e).toMatchObject({ tipo: 'comiendo', desde: T0, cierraSola: T0 + 2 * H, finSupuesto: T0 + H, minutos: 20 })
  })

  it('sin calorías nunca abre una comida', () => {
    expect(comidaAbierta([comida(T0, null, { tipo: 'sin_calorias' })])).toBeUndefined()
  })

  it('pasadas 2 h sin «Terminé» se ve como lo dejará el servidor: ayuno automático desde la hora + 1 h', () => {
    const e = estadoAyuno({ activo: null, historial: [], comidas: [comida(T0, null)] }, T0 + 3 * H)
    expect(e).toMatchObject({ tipo: 'ayunando', desde: T0 + H, automatico: true, horas: 2, meta: 16 })
  })

  it('un ayuno automático es pausa hasta la mitad de su meta (mínimo 1 h)', () => {
    const a: Ayuno = { id: 'a', protocolo: '16:8', metaHoras: 16, inicio: iso(T0), fin: null, automatico: true }
    expect(pausaHasta(a)).toBe(T0 + 8 * H)
    expect(pausaHasta({ ...a, metaHoras: 1 })).toBe(T0 + H)
    expect(pausaHasta({ ...a, automatico: false })).toBeNull()
    expect(estadoAyuno({ activo: a, historial: [] }, T0 + 2 * H)).toMatchObject({ pausaHasta: T0 + 8 * H })
    expect(estadoAyuno({ activo: a, historial: [] }, T0 + 9 * H)).toMatchObject({ pausaHasta: null })
  })

  it('cuánto duró: solo con inicio marcado y cerrada', () => {
    expect(minutosDeComida(comida(T0, T0 + 35 * 60_000))).toBe(35)
    expect(minutosDeComida(comida(T0, null))).toBeNull()
    expect(minutosDeComida(comida(T0, T0, { sinInicio: true }))).toBeNull()
  })
})
