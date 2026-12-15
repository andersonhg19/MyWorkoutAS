import { LIMITES_PRUDENTES } from '@cinta'
import { Paso, PasoFijo, aplanar } from '@sesion/plan'

import { IdPlan, PLANES, PerfilDeEntreno, SUELTAS, SesionDePlan, sesionDelPlan, sesionSuelta } from '..'
import { TABLAS } from '../catalogo'

const perfil = (cambios: Partial<PerfilDeEntreno> = {}): PerfilDeEntreno => ({
  edad: 38,
  sexo: 'X',
  pesoKg: 70,
  alturaCm: 170,
  nivel: 'activo',
  objetivo: 'habito',
  diasPorSemana: 4,
  minutosPorSesion: 45,
  correPermitido: true,
  betabloqueante: false,
  embarazo: false,
  ...cambios,
})

/** La persona de ejemplo con que se calcularon las tablas. */
const ejemplo = perfil({ ritmoCaminar: 5.2, ritmoTrotar: 7.8, ritmo5k: 9.5 })
const AMPLIA = { velMin: 0.8, velMax: 16, inclMax: 15 }

const plano = (pasos: Paso[]): PasoFijo[] =>
  pasos.flatMap((p) => {
    if (p.type === 'repeat') return Array.from({ length: p.times }, () => plano(p.steps)).flat()
    if (p.type === 'ramp') throw new Error('Los planes no usan rampas')
    return [p]
  })

type ConPasos = Pick<SesionDePlan, 'steps' | 'minutosPrevistos'>
const minutos = (s: ConPasos): number => plano(s.steps).reduce((t, p) => t + p.duration, 0) / 60

const todasLasSesiones = PLANES.flatMap(({ id }) =>
  TABLAS[id].flatMap((semana, i) => semana.map((_, j) => ({ id, semana: i + 1, sesion: j + 1 }))),
)

const PERFILES: Record<string, PerfilDeEntreno> = {
  ejemplo,
  sedentario: perfil({ nivel: 'nada', pesoKg: 95, alturaCm: 160, correPermitido: false }),
  mayor: perfil({ edad: 70, nivel: 'poco' }),
  mayorQueTrota: perfil({ edad: 68, ritmoCaminar: 5, ritmoTrotar: 7, ritmo5k: 8.2 }),
  embarazo: perfil({ embarazo: true, betabloqueante: true }),
  menor: perfil({ edad: 15 }),
  rapido: perfil({ ritmoCaminar: 7, ritmoTrotar: 11, ritmo5k: 15 }),
  sinMedir: perfil({ nivel: 'poco', edad: 62 }),
}
const LIMITES = [6, 10, 16].flatMap((velMax) =>
  [0, 8, 15].flatMap((inclMax) => [0.8, 1].map((velMin) => ({ velMin, velMax, inclMax }))),
)
const unDecimal = (x: number) => Math.abs(x * 10 - Math.round(x * 10)) < 1e-6
const segundos = (pasos: PasoFijo[], intent: PasoFijo['intent']) =>
  pasos.filter((x) => x.intent === intent).reduce((t, x) => t + x.duration, 0)

type Lim = (typeof LIMITES)[number]
const fallasDe = (s: ConPasos, p: PerfilDeEntreno, lim: Lim): string[] => {
  const pasos = plano(s.steps)
  const todos = (f: (x: PasoFijo) => boolean) => pasos.every(f)
  const desvio = minutos(s) / s.minutosPrevistos
  const maxima = Math.max(...pasos.map((x) => x.speed))
  const salto = Math.max(...pasos.slice(1).map((x, i) => Math.abs(x.speed - pasos[i].speed)))
  const reglas: Record<string, boolean> = {
    duracionEntera: todos((x) => x.duration > 0 && Number.isInteger(x.duration)),
    velocidad: todos((x) => x.speed >= lim.velMin && x.speed <= lim.velMax && unDecimal(x.speed)),
    inclinacion: todos((x) => x.incline! >= 0 && x.incline! <= lim.inclMax && Number.isInteger(x.incline)),
    duracionPrevista: desvio >= 0.9 && desvio <= 1.1,
    calienta: pasos[0].intent === 'calentar' && segundos(pasos, 'calentar') >= (p.edad >= 65 ? 480 : 300),
    enfria: pasos[pasos.length - 1].intent === 'enfriar' && segundos(pasos, 'enfriar') >= 300,
    saltos: salto <= maxima * 0.65,
    arranque: pasos[0].speed <= (p.edad >= 65 ? 3 : 6),
    sinNaN: !/null|NaN/.test(JSON.stringify(s)),
  }
  return Object.keys(reglas).filter((r) => !reglas[r])
}

it.each(Object.entries(PERFILES))('sesiones sueltas, perfil %s', (_nombre, p) => {
  for (const lim of LIMITES)
    for (const x of SUELTAS) expect([x.id, ...fallasDe(sesionSuelta(x, p, lim), p, lim)]).toEqual([x.id])
})

describe.each(Object.entries(PERFILES))('todas las sesiones, perfil %s', (_nombre, p) => {
  it.each(LIMITES)('cumple con velMin $velMin, velMax $velMax, inclMax $inclMax', (lim) => {
    const fallas = todasLasSesiones.flatMap(({ id, semana, sesion }) => {
      const s = sesionDelPlan(id, semana, sesion, p, lim)
      return fallasDe(s, p, lim).map((regla) => `${s.id} ${regla}`)
    })
    expect(fallas).toEqual([])
  })
})

/* Minutos obligatorios por semana de la fuente (P5: progresión propia). 31,5 min de prueba de 5 km a 9,5 km/h. */
const MINUTOS: Record<IdPlan, number[]> = {
  P1: [60, 68, 78, 66, 88, 94, 103, 110],
  P2: [120, 127, 140, 111, 148, 161, 166, 133, 177, 189, 198, 158],
  P3: [125, 135, 146, 115, 154, 165, 170, 132, 179, 187, 199, 143],
  P4: [131, 143, 153, 119, 164, 178, 184, 139, 196, 148],
  P5: [84, 84, 91, 78, 92.5, 102, 109, 93, 118, 122, 132, 125],
  P6: [161, 174, 184, 148, 188, 202, 213, 143.6],
  P7: [116, 124, 133, 106, 133, 135, 135, 122.6],
  P8: [51, 52, 59, 45],
  P9: [114, 122, 136, 114, 144, 152, 160, 128, 162, 164, 172, 136],
  P10: [58, 62, 70, 60, 73, 77, 85, 68, 88, 92, 100, 84],
  P11: [75, 78, 84, 75, 90, 96, 102, 105],
  P12: [130, 137, 149, 121, 159, 170, 180, 139, 194, 195],
  P13: [86, 94, 99, 84, 105, 111, 120, 91, 120, 101],
  P14: [88, 95, 102, 83, 106, 114, 122, 98],
  P15: [120, 128, 141, 113, 147, 160, 169, 133, 172, 165],
  P16: [65, 69, 74, 65, 79, 84, 90, 90],
  P17: [106, 109, 112.5, 94, 121, 130, 140, 110, 145, 150],
  P18: [175, 184, 199, 156, 203, 211, 224, 174, 228, 243, 248, 200],
  P19: [126, 137, 138.5, 114, 148, 154, 165, 123],
  P20: [125, 134, 141, 107],
}

describe('dosis de las tablas', () => {
  const semanal = (id: IdPlan, semana: number) =>
    TABLAS[id][semana - 1]
      .map((_, i) => sesionDelPlan(id, semana, i + 1, ejemplo, AMPLIA))
      .filter((s) => !s.plan.opcional)

  it.each(PLANES)('$id suma los minutos previstos cada semana', ({ id, semanas }) => {
    const suma = Array.from({ length: semanas }, (_, i) =>
      semanal(id, i + 1).reduce((t, s) => t + s.minutosPrevistos, 0),
    )
    expect(suma).toHaveLength(MINUTOS[id].length)
    suma.forEach((m, i) => expect(Math.abs(m - MINUTOS[id][i])).toBeLessThan(0.15))
  })

  it.each(PLANES)('$id no sube más de 20 % por semana y baja en las descargas', ({ id, semanas, descargas }) => {
    let mayor = 0
    for (let n = 1; n <= semanas; n += 1) {
      const m = semanal(id, n).reduce((t, s) => t + minutos(s), 0)
      if (mayor) expect(m / mayor).toBeLessThanOrEqual(1.2)
      if (descargas.includes(n)) expect(m).toBeLessThan(mayor)
      mayor = Math.max(mayor, m)
    }
  })

  it('P5: la sesión más larga crece como mucho 10 % en distancia y 5 min de trote', () => {
    let km = 0
    let trote = 0
    for (let n = 2; n <= 12; n += 1) {
      for (const s of semanal('P5', n)) {
        const pasos = plano(s.steps)
        const d = pasos.reduce((t, x) => t + (x.speed * x.duration) / 3600, 0)
        const corre = pasos.filter((x) => x.intent === 'correr').reduce((t, x) => t + x.duration / 60, 0)
        if (km) expect(d / km).toBeLessThanOrEqual(1.105)
        if (trote) expect(corre - trote).toBeLessThanOrEqual(5)
        km = Math.max(km, d)
        trote = Math.max(trote, corre)
      }
    }
    expect(trote).toBe(36)
  })
})

describe('casos concretos', () => {
  it('P2 semana 6 sesión 2 da las cuestas de la tabla', () => {
    const s = sesionDelPlan('P2', 6, 2, ejemplo, AMPLIA)
    expect(minutos(s)).toBe(40)
    expect(s.steps[2]).toMatchObject({
      type: 'repeat',
      times: 5,
      steps: [
        { duration: 240, speed: 3.9, incline: 6, intent: 'caminar' },
        { duration: 120, speed: 4.4, incline: 0, intent: 'recuperar' },
      ],
    })
    expect(s.limitadaPorCinta).toBe(false)
    expect(s.esfuerzoPrevisto).toBe(5)
  })

  it('P7 semana 5 sesión 1 da el 4×4', () => {
    const s = sesionDelPlan('P7', 5, 1, ejemplo, AMPLIA)
    expect(minutos(s)).toBe(43)
    expect(s.steps[1]).toMatchObject({ duration: 360, speed: 6.8, incline: 1 })
    expect(s.steps[2]).toMatchObject({
      times: 4,
      steps: [
        { duration: 240, speed: 9.3, incline: 1, intent: 'correr' },
        { duration: 180, speed: 5.7, incline: 0, intent: 'recuperar' },
      ],
    })
    expect(s.avisos.join()).toContain('La máxima de hoy es 9,3 km/h')
    expect(s.esfuerzoPrevisto).toBe(7)
  })

  it('la semana 1 va al 95 % y el mantenimiento da la vuelta', () => {
    expect(plano(sesionDelPlan('P1', 1, 1, ejemplo, AMPLIA).steps)[2].speed).toBe(4.4)
    expect(sesionDelPlan('P8', 5, 1, ejemplo, AMPLIA).minutosPrevistos).toBe(26)
    expect(sesionDelPlan('P8', 8, 1, ejemplo, AMPLIA).plan.descarga).toBe(true)
  })

  it('la prueba de 5 km dura lo que la persona tarda; caminando son 30 min', () => {
    const corriendo = sesionDelPlan('P6', 8, 4, ejemplo, AMPLIA)
    expect(minutos(corriendo)).toBeCloseTo(46.6, 1)
    expect(plano(corriendo.steps)[2]).toMatchObject({ speed: 9.5, incline: 1 })
    const lenta = sesionDelPlan('P6', 8, 4, perfil({ ritmo5k: 12 }), { ...AMPLIA, velMax: 10 })
    expect(plano(lenta.steps)[2]).toMatchObject({ speed: 10, incline: 1, duration: 1800 })
    const caminando = sesionDelPlan('P7', 8, 3, perfil({ correPermitido: false }), AMPLIA)
    expect(plano(caminando.steps)[2]).toMatchObject({ duration: 1800, speed: 5.2, incline: 0 })
  })

  it('sin correr, ningún plan trota; solo P14 pasa del paso vivo, y poco', () => {
    for (const { id, semana, sesion } of todasLasSesiones) {
      const s = sesionDelPlan(id, semana, sesion, { ...ejemplo, correPermitido: false }, { ...AMPLIA, inclMax: 0 })
      expect(s.kmCarrera).toBe(0)
      const tope = id === 'P14' ? 5.2 * 1.1 : 5.2
      expect(plano(s.steps).every((x) => x.speed <= tope && x.intent !== 'correr')).toBe(true)
    }
  })

  it('sin cuesta avisa que manda el esfuerzo', () => {
    const s = sesionDelPlan('P3', 9, 1, ejemplo, { ...AMPLIA, inclMax: 0 })
    expect(s.limitadaPorCinta).toBe(true)
    expect(s.avisos[0]).toContain('guíate por el esfuerzo')
    expect(plano(s.steps)[2].cue).not.toContain('Cuesta')
    const lenta = sesionDelPlan('P4', 2, 1, ejemplo, { ...AMPLIA, velMax: 6 })
    expect(lenta.avisos).toContain('Con tu velocidad máxima no se puede trotar: hoy es caminando')
    expect(plano(s.steps)[2].cue).toContain('8 a 9 sobre 10')
  })

  it('embarazo y menores no pasan de moderado, y embarazo no pasa de 4 %', () => {
    for (const p of [perfil({ embarazo: true }), perfil({ edad: 16 })]) {
      for (const { id, semana, sesion } of todasLasSesiones) {
        const s = sesionDelPlan(id, semana, sesion, p, AMPLIA)
        expect(s.esfuerzoPrevisto).toBeLessThanOrEqual(5)
        if (p.embarazo) expect(plano(s.steps).every((x) => x.incline! <= 4)).toBe(true)
      }
    }
  })

  it('el IMC alto y la cinta que no baja dejan su rastro', () => {
    const alto = { ...ejemplo, pesoKg: 110 }
    expect(plano(sesionDelPlan('P2', 6, 3, alto, AMPLIA).steps)[2].speed).toBe(4.4)
    expect(sesionDelPlan('P5', 2, 1, alto, AMPLIA).avisos.join()).toContain('dos veces')
    const cinta = sesionDelPlan('P2', 3, 3, perfil({ ritmoCaminar: 2.5 }), { ...AMPLIA, velMin: 3, inclMax: 0 })
    expect(cinta.avisos.join()).toContain('no baja tanto')
    expect(minutos(cinta)).toBe(32.5)
  })

  it('aplica ajustes de ritmo, minutos, zona y topes', () => {
    const base = sesionDelPlan('P6', 6, 2, ejemplo, AMPLIA)
    const suave = sesionDelPlan('P6', 6, 2, ejemplo, AMPLIA, { ritmo: 0.9, minutos: 0.9, topeZona: 3 })
    expect(suave.minutosPrevistos).toBeCloseTo(15 + (base.minutosPrevistos - 15) * 0.9, 1)
    expect(plano(suave.steps)[2].speed).toBe(7.6)
    const enfermo = sesionDelPlan('P6', 6, 2, ejemplo, AMPLIA, { topeZona: 1, maxMinutos: 20 })
    expect(enfermo.minutosPrevistos).toBe(20)
    expect(enfermo.kmCarrera).toBe(0)
    expect(enfermo.esfuerzoPrevisto).toBe(3)
    const corta = sesionDelPlan('P6', 6, 4, ejemplo, AMPLIA, { maxKmCarrera: 5 })
    expect(corta.kmCarrera).toBeLessThanOrEqual(5.02)
    expect(corta.kmCarrera).toBeGreaterThan(4.9)
    expect(sesionDelPlan('P6', 6, 4, ejemplo, AMPLIA, { maxKmCarrera: 50 }).minutosPrevistos).toBe(63)
    const p5 = sesionDelPlan('P5', 9, 1, ejemplo, AMPLIA, { maxKmCarrera: 1 })
    expect(p5.minutosPrevistos).toBe(40)
    expect(p5.avisos.join()).toContain('repetir la semana anterior')
  })

  it('el alargue por falta de cuesta respeta los minutos máximos', () => {
    const sinCuesta = { ...AMPLIA, inclMax: 0 }
    const libre = sesionDelPlan('P2', 9, 1, ejemplo, sinCuesta)
    expect(minutos(sesionDelPlan('P2', 2, 1, ejemplo, { ...AMPLIA, velMax: 4, inclMax: 2 }))).toBeGreaterThan(30)
    expect(minutos(libre)).toBeLessThanOrEqual(libre.minutosPrevistos * 1.1)
    const tope = sesionDelPlan('P2', 2, 1, ejemplo, { ...AMPLIA, velMax: 4, inclMax: 2 }, { maxMinutos: 30 })
    expect(minutos(tope)).toBe(30)
  })

  it('rechaza lo que no existe', () => {
    expect(() => sesionDelPlan('P1', 9, 1, ejemplo, AMPLIA)).toThrow(RangeError)
    expect(() => sesionDelPlan('P1', 1, 4, ejemplo, AMPLIA)).toThrow(RangeError)
    expect(() => sesionDelPlan('P99' as IdPlan, 1, 1, ejemplo, AMPLIA)).toThrow(RangeError)
    expect(() => sesionDelPlan('P1', 1, 1, ejemplo, { ...AMPLIA, velMax: NaN })).toThrow(RangeError)
  })

  it('la sesión de la app la aplana sin recortar', () => {
    const limites = { ...LIMITES_PRUDENTES, ...AMPLIA, admiteInclinacion: true }
    for (const { id, semana, sesion } of todasLasSesiones) {
      const s = sesionDelPlan(id, semana, sesion, ejemplo, AMPLIA)
      const { tramos, recortado } = aplanar(s, limites, AMPLIA)
      expect(recortado).toBe(false)
      expect(tramos.map((t) => t.velocidad)).toEqual(plano(s.steps).map((x) => x.speed))
    }
  })
})
