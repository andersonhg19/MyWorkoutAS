import type { Ayuno } from '@servicios/casa'

import { mesDeAyunos, rachaDeAyunos } from '../ayuno'
import { aDiaCorto, aMes, aMiles, usarIdioma } from '../formato'

/** Un ayuno que terminó el día `d` de diciembre de 2026 a mediodía y duró `h` horas, con meta de 14. */
const hecho = (d: number, h: number): Ayuno => {
  const fin = new Date(2026, 11, d, 12)
  return {
    id: `${d}-${h}`,
    protocolo: '14:10',
    metaHoras: 14,
    inicio: new Date(fin.getTime() - h * 3_600_000).toISOString(),
    fin: fin.toISOString(),
  }
}

describe('el mes de ayunos', () => {
  it('empieza en lunes, cuenta el día en que terminó y se queda con el más largo', () => {
    const { huecos, dias } = mesDeAyunos([hecho(3, 6), hecho(3, 15), hecho(4, 10)], new Date(2026, 11, 20))
    /* El 1 de diciembre de 2026 es martes: un hueco. */
    expect(huecos).toBe(1)
    expect(dias).toHaveLength(31)
    expect(dias[2]).toMatchObject({ fecha: '2026-12-03', dia: 3, horas: 15, cumplido: true })
    expect(dias[3]).toMatchObject({ horas: 10, cumplido: false })
    expect(dias[4]).toMatchObject({ horas: 0, cumplido: false })
  })

  it('el que va en curso no cuenta todavía', () => {
    const abierto = { ...hecho(5, 15), fin: null }
    expect(mesDeAyunos([abierto], new Date(2026, 11, 5)).dias.every((d) => d.horas === 0)).toBe(true)
  })

  it('la racha sigue viva si hoy aún no se cumple, y se corta con un día sin meta', () => {
    const tres = [hecho(16, 14), hecho(17, 14), hecho(18, 16)]
    expect(rachaDeAyunos(tres, new Date(2026, 11, 18, 20))).toBe(3)
    expect(rachaDeAyunos(tres, new Date(2026, 11, 19, 8))).toBe(3)
    expect(rachaDeAyunos(tres, new Date(2026, 11, 20, 8))).toBe(0)
    expect(rachaDeAyunos([...tres, hecho(19, 5)], new Date(2026, 11, 20, 8))).toBe(0)
  })
})

describe('fechas y miles en el idioma elegido', () => {
  afterEach(() => usarIdioma('es'))
  it('cambia con la persona, no con el navegador', () => {
    const d = new Date(2026, 11, 18, 12)
    expect(aMes(d)).toMatch(/diciembre/)
    expect(aMiles(4500.4)).toBe('4.500')
    usarIdioma('en')
    expect(aMes(d)).toMatch(/December/)
    expect(aDiaCorto(d.getTime())).toMatch(/Dec/)
    expect(aMiles(4500.4)).toBe('4,500')
  })
})
