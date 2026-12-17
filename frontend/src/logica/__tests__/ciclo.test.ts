import { iniciosDeRegla, pideSuave, resumenDelCiclo } from '@logica/ciclo'
import type { DiaDeCiclo } from '@servicios/casa'

const d = (fecha: string, regla: DiaDeCiclo['regla'], extra: Partial<DiaDeCiclo> = {}): DiaDeCiclo => ({
  fecha,
  regla,
  sintomas: [],
  energia: null,
  ...extra,
})

describe('ciclo', () => {
  it('encuentra los inicios y el día del ciclo, sin predecir nada', () => {
    const dias = [d('2026-01-01', 2), d('2026-01-02', 1), d('2026-01-29', 3), d('2026-01-30', 2), d('2026-02-26', 1)]
    expect(iniciosDeRegla(dias)).toEqual(['2026-01-01', '2026-01-29', '2026-02-26'])
    const r = resumenDelCiclo(dias, '2026-03-04')
    expect(r.largos).toEqual([28, 28])
    expect(r.promedio).toBe(28)
    expect(r.diaDelCiclo).toBe(7)
    expect(r.avisos).toEqual([])
    expect(resumenDelCiclo([], '2026-03-04').diaDelCiclo).toBeNull()
  })

  it('avisa sin regla 90 días, ciclos fuera de 21-35 y regla de más de 7 días', () => {
    expect(resumenDelCiclo([d('2026-01-01', 2)], '2026-04-05').avisos[0]).toMatch(/90 días/)
    const cortos = ['2026-01-01', '2026-01-19', '2026-02-06', '2026-02-24'].map((f) => d(f, 2))
    expect(resumenDelCiclo(cortos, '2026-02-25').avisos.join()).toMatch(/21 o más de 35/)
    const largos = Array.from({ length: 9 }, (_, n) => d(`2026-03-0${n + 1}`, 1))
    expect(resumenDelCiclo(largos, '2026-03-09').avisos.join()).toMatch(/más de 7 días/)
  })

  it('pide algo suave con síntomas que lo piden, regla abundante o energía baja', () => {
    expect(pideSuave(undefined)).toBe(false)
    expect(pideSuave(d('2026-03-04', 1, { sintomas: ['hinchazon'] }))).toBe(false)
    expect(pideSuave(d('2026-03-04', 1, { sintomas: ['colicos'] }))).toBe(true)
    expect(pideSuave(d('2026-03-04', 3))).toBe(true)
    expect(pideSuave(d('2026-03-04', 0, { energia: 2 }))).toBe(true)
  })
})
