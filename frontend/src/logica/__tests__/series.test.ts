import { vaCorriendo, vo2 } from '@sesion'

import {
  NIVELES,
  SERIES,
  VEL_MAX_CAMINANDO,
  completada,
  conTopes,
  entrenoDeSerie,
  fichaDe,
  inclMaxima,
  metMaximo,
  refDeSerie,
  serieDe,
  sugerirNivel,
} from '../series'

const fijos = (e: ReturnType<typeof entrenoDeSerie>) => e.steps.flatMap((p) => (p.type === 'steady' ? [p] : []))

describe('series de cinta con niveles', () => {
  it.each(SERIES.map((s) => [s.id, s] as const))(
    '%s: cada nivel cumple los topes y es más duro que el anterior',
    (_, serie) => {
      let antes = 0
      for (const n of NIVELES) {
        const e = entrenoDeSerie(serie, n)
        const ficha = fichaDe(e, 90, serie.trota)
        expect(ficha.metPico).toBeLessThanOrEqual(metMaximo(n) + 0.05)
        for (const p of fijos(e)) {
          expect(p.duration).toBeGreaterThanOrEqual(30)
          expect(p.incline ?? 0).toBeLessThanOrEqual(inclMaxima(n))
          if (p.intent !== 'correr') expect(p.speed).toBeLessThanOrEqual(VEL_MAX_CAMINANDO)
          if ((p.incline ?? 0) > 8) expect(p.speed).toBeLessThanOrEqual(5.5)
        }
        /* Trabajo total (kcal a peso fijo) nunca baja al subir de nivel. */
        expect(ficha.kcal).toBeGreaterThanOrEqual(antes - 1)
        antes = ficha.kcal
      }
    },
  )

  it('entre tramos no hay saltos bruscos sin rampa', () => {
    for (const serie of SERIES) {
      for (const n of NIVELES) {
        const pasos = entrenoDeSerie(serie, n).steps
        for (let k = 1; k < pasos.length; k++) {
          const a = pasos[k - 1]
          const b = pasos[k]
          if (a.type !== 'steady' || b.type !== 'steady') continue
          const salto = Math.abs(a.speed - b.speed) > 2 || Math.abs((a.incline ?? 0) - (b.incline ?? 0)) > 4
          expect(salto).toBe(false)
        }
      }
    }
  })

  it('los intervalos suben de vueltas: 4, 5 y 6', () => {
    const vueltas = (n: number) =>
      fijos(entrenoDeSerie(serieDe('intervalos')!, n)).filter((p) => p.cue?.startsWith('Rápido')).length
    expect([vueltas(1), vueltas(4), vueltas(7), vueltas(10)]).toEqual([4, 5, 6, 6])
  })

  it('respeta los topes de la persona y la cinta', () => {
    const e = entrenoDeSerie(serieDe('cuestas')!, 10, { velMax: 4.5, inclMax: 5 })
    for (const p of fijos(e)) {
      expect(p.speed).toBeLessThanOrEqual(4.5)
      expect(p.incline ?? 0).toBeLessThanOrEqual(5)
    }
  })

  it('con el MET pasado baja primero la velocidad y luego la inclinación', () => {
    const r = conTopes('subir', 6.5, 12, 1, { velMax: 20, inclMax: 20 })
    expect(vo2(r.vel, r.incl, vaCorriendo(r.vel)) / 3.5).toBeLessThanOrEqual(5.01)
    expect(r.incl).toBeLessThanOrEqual(10)
    const trote = conTopes('trotar', 8, 0, 10, { velMax: 20, inclMax: 20 })
    expect(trote.vel).toBeGreaterThan(VEL_MAX_CAMINANDO)
  })

  it('niveles fuera de rango se acomodan y la ficha tiene sentido', () => {
    expect(entrenoDeSerie(SERIES[0], 0).id).toBe('serie-paseo-n1')
    expect(entrenoDeSerie(SERIES[0], 15).id).toBe('serie-paseo-n10')
    const f = fichaDe(entrenoDeSerie(serieDe('paseo')!, 1), 115, false)
    expect(f.minutos).toBe(20)
    expect(f.kcal).toBeGreaterThan(60)
    expect(refDeSerie('serie-cuestas-n4')).toEqual({ id: 'cuestas', nivel: 4 })
    expect(refDeSerie('serie-nada-n4')).toBeNull()
    expect(refDeSerie(undefined)).toBeNull()
    expect(completada(900, 1000)).toBe(true)
    expect(completada(899, 1000)).toBe(false)
  })
})

describe('nivel sugerido', () => {
  const hoy = new Date('2026-12-15T12:00:00Z')
  const vez = (dias: number, nivel: number, completa = true, sensacion?: 'facil' | 'bien' | 'cansancio' | 'dolor') => ({
    fecha: new Date(hoy.getTime() - dias * 86_400_000).toISOString(),
    nivel,
    completada: completa,
    sensacion,
  })
  it('sin historia empieza en 1', () => expect(sugerirNivel([], hoy)).toMatchObject({ nivel: 1, cambio: 'mantener' }))
  it('dos completas y fáciles suben', () =>
    expect(sugerirNivel([vez(1, 3, true, 'facil'), vez(3, 3, true, 'facil')], hoy)).toMatchObject({
      nivel: 4,
      cambio: 'subir',
    }))
  it('no sube dos veces en la misma semana', () =>
    expect(
      sugerirNivel([vez(1, 4, true, 'facil'), vez(2, 4, true, 'facil'), vez(4, 3, true, 'facil')], hoy),
    ).toMatchObject({ nivel: 4, cambio: 'mantener' }))
  it('sí sube pasada la semana', () =>
    expect(
      sugerirNivel([vez(1, 4, true, 'facil'), vez(8, 4, true, 'facil'), vez(10, 3, true, 'facil')], hoy),
    ).toMatchObject({ nivel: 5, cambio: 'subir' }))
  it('el dolor baja', () =>
    expect(sugerirNivel([vez(1, 5, true, 'dolor')], hoy)).toMatchObject({ nivel: 4, cambio: 'bajar' }))
  it('dos incompletas bajan', () =>
    expect(sugerirNivel([vez(1, 5, false), vez(2, 5, false)], hoy)).toMatchObject({ nivel: 4, cambio: 'bajar' }))
  it('dos con cansancio bajan', () =>
    expect(sugerirNivel([vez(1, 5, true, 'cansancio'), vez(2, 5, true, 'cansancio')], hoy)).toMatchObject({
      cambio: 'bajar',
    }))
  it('una incompleta mantiene', () =>
    expect(sugerirNivel([vez(1, 5, false), vez(2, 5, true, 'facil')], hoy)).toMatchObject({
      nivel: 5,
      cambio: 'mantener',
    }))
  it('una fácil anima a repetir para subir', () =>
    expect(sugerirNivel([vez(1, 5, true, 'facil')], hoy).porque).toMatch(/subes de nivel/))
  it('bien mantiene', () =>
    expect(sugerirNivel([vez(1, 5, true, 'bien'), vez(2, 5, true, 'bien')], hoy)).toMatchObject({
      nivel: 5,
      cambio: 'mantener',
    }))
  it('más de dos semanas sin hacerla baja uno', () =>
    expect(sugerirNivel([vez(20, 5, true, 'facil')], hoy)).toMatchObject({ nivel: 4, cambio: 'bajar' }))
  it('en el 1 no baja de 1 y en el 10 no sube', () => {
    expect(sugerirNivel([vez(1, 1, true, 'dolor')], hoy)).toMatchObject({ nivel: 1, cambio: 'mantener' })
    expect(sugerirNivel([vez(20, 1)], hoy)).toMatchObject({ nivel: 1, cambio: 'mantener' })
    expect(sugerirNivel([vez(1, 1, false), vez(2, 1, false)], hoy)).toMatchObject({ nivel: 1, cambio: 'mantener' })
    expect(sugerirNivel([vez(1, 10, true, 'facil'), vez(9, 10, true, 'facil')], hoy)).toMatchObject({
      nivel: 10,
      cambio: 'mantener',
    })
  })
})
