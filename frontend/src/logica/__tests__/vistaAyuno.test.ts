import type { EstadoAyuno } from '../ayuno'
import { poseDeAyuno, vistaDeAyuno } from '../vistaAyuno'

const t = (_: string, texto: string, datos: Record<string, string | number> = {}) =>
  texto.replace(/\{(\w+)\}/g, (x, k: string) => String(datos[k] ?? x))
const H = 3_600_000
const MEDIODIA = new Date(2026, 2, 4, 12).getTime()
const NOCHE = new Date(2026, 2, 4, 23).getTime()
const ayunando = (horas: number, ahora = MEDIODIA) =>
  ({ tipo: 'ayunando', horas, meta: 16, desde: ahora - horas * H }) as EstadoAyuno

describe('lo que se ve del ayuno', () => {
  it('Chadacami hace lo del momento', () => {
    expect(poseDeAyuno(ayunando(3), MEDIODIA)).toBe('agua')
    expect(poseDeAyuno(ayunando(15.5), MEDIODIA)).toBe('anima')
    expect(poseDeAyuno(ayunando(16), MEDIODIA)).toBe('celebra')
    expect(poseDeAyuno(ayunando(3, NOCHE), NOCHE)).toBe('descansa')
    expect(poseDeAyuno({ tipo: 'libre' } as EstadoAyuno, MEDIODIA)).toBe('hola')
    expect(poseDeAyuno({ tipo: 'cerrada' } as EstadoAyuno, MEDIODIA)).toBe('piensa')
    expect(poseDeAyuno({ tipo: 'ventana' } as EstadoAyuno, MEDIODIA)).toBe('come')
  })

  it('siempre dice desde cuándo y hasta cuándo', () => {
    const v = vistaDeAyuno(ayunando(4), 16, MEDIODIA, t)
    expect(v).toMatchObject({ titulo: 'Ayunando', cifra: '4 h 00 min', pie: 'de 16 h', parte: 0.25, tono: 'ayuno' })
    expect(v.inicio).toEqual({ rotulo: 'Empezó', ms: MEDIODIA - 4 * H })
    expect(v.fin).toEqual({ rotulo: 'Termina', ms: MEDIODIA + 12 * H })
    expect(vistaDeAyuno(ayunando(17), 16, MEDIODIA, t)).toMatchObject({
      titulo: '¡Meta cumplida!',
      fin: { rotulo: 'Meta' },
    })
  })

  it('comiendo, en la ventana y sin empezar', () => {
    const comiendo = (minutos: number) =>
      vistaDeAyuno(
        { tipo: 'comiendo', minutos, desde: MEDIODIA - minutos * 60_000, cierraSola: MEDIODIA + H } as EstadoAyuno,
        16,
        MEDIODIA,
        t,
      )
    expect(comiendo(30)).toMatchObject({ cifra: '30 min', parte: 0.5, fin: { rotulo: 'Se cierra sola' } })
    expect(comiendo(75)).toMatchObject({ cifra: '1 h 15 min', parte: 1 })
    const ventana = { tipo: 'ventana', desde: MEDIODIA - 2 * H, cierra: MEDIODIA + 6 * H } as EstadoAyuno
    expect(vistaDeAyuno(ventana, 16, MEDIODIA, t)).toMatchObject({ cifra: '6 h 00 min', parte: 0.25, tono: 'ventana' })
    expect(vistaDeAyuno({ tipo: 'libre' } as EstadoAyuno, 14, MEDIODIA, t)).toMatchObject({
      titulo: '¿Empezamos?',
      cifra: '14 h',
      fin: { ms: MEDIODIA + 14 * H },
    })
  })
})
