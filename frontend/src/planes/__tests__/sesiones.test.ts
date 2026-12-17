import { LIMITES_PRUDENTES } from '@cinta'
import { Paso, PasoFijo, aplanar } from '@sesion/plan'

import {
  NIVELES,
  PLANES,
  PerfilDeEntreno,
  SUELTAS,
  SesionDePlan,
  caminarMaximo,
  metDe,
  planDe,
  sesionDelPlan,
  sesionSuelta,
  tablaDe,
  topeMet,
} from '..'
import type { IdPlan, NivelPlan, Sexo } from '../tipos'

const perfil = (cambios: Partial<PerfilDeEntreno> = {}): PerfilDeEntreno => ({
  edad: 38,
  sexo: 'X',
  pesoKg: 70,
  alturaCm: 170,
  diasPorSemana: 4,
  minutosPorSesion: 45,
  correPermitido: true,
  betabloqueante: false,
  embarazo: false,
  ...cambios,
})

const AMPLIA = { velMin: 0.8, velMax: 20, inclMax: 15 }

const plano = (pasos: Paso[]): PasoFijo[] =>
  pasos.flatMap((p) => {
    if (p.type === 'repeat') return Array.from({ length: p.times }, () => plano(p.steps)).flat()
    if (p.type === 'ramp') throw new Error('Los planes no usan rampas')
    return [p]
  })

type ConPasos = Pick<SesionDePlan, 'steps' | 'minutosPrevistos'>
const minutos = (s: ConPasos): number => plano(s.steps).reduce((t, p) => t + p.duration, 0) / 60

interface Una {
  id: IdPlan
  nivel: NivelPlan
  semana: number
  sesion: number
}
const todasLasSesiones: Una[] = PLANES.flatMap(({ id, niveles }) =>
  niveles.flatMap((nivel) =>
    tablaDe(id, nivel).flatMap((semana, i) => semana.map((_, j) => ({ id, nivel, semana: i + 1, sesion: j + 1 }))),
  ),
)
const de = ({ id, nivel, semana, sesion }: Una, p: PerfilDeEntreno, lim = AMPLIA) =>
  sesionDelPlan(id, nivel, semana, sesion, p, lim)

const PERFILES: Record<string, PerfilDeEntreno> = {
  mujer: perfil({ sexo: 'F', alturaCm: 158 }),
  hombre: perfil({ sexo: 'M', alturaCm: 178 }),
  sedentaria: perfil({ sexo: 'F', pesoKg: 98, alturaCm: 160, correPermitido: false }),
  mayor: perfil({ edad: 70 }),
  mayorQueTrota: perfil({ edad: 68, ritmoCaminar: 5, ritmoTrotar: 7, ritmo5k: 8.2 }),
  embarazo: perfil({ sexo: 'F', embarazo: true, betabloqueante: true }),
  menor: perfil({ edad: 15 }),
  rapido: perfil({ ritmoCaminar: 7, ritmoTrotar: 11, ritmo5k: 15 }),
}
const LIMITES = [6, 10, 16].flatMap((velMax) =>
  [0, 8, 15].flatMap((inclMax) => [0.8, 1].map((velMin) => ({ velMin, velMax, inclMax }))),
)
const unDecimal = (x: number) => Math.abs(x * 10 - Math.round(x * 10)) < 1e-6
const segundos = (pasos: PasoFijo[], intent: PasoFijo['intent']) =>
  pasos.filter((x) => x.intent === intent).reduce((t, x) => t + x.duration, 0)

type Lim = (typeof LIMITES)[number]
const fallasDe = (
  s: SesionDePlan | (ConPasos & { metMax: number; topeMet: number }),
  p: PerfilDeEntreno,
  lim: Lim,
  calienta = true,
): string[] => {
  const pasos = plano(s.steps)
  const todos = (f: (x: PasoFijo) => boolean) => pasos.every(f)
  const desvio = minutos(s) / s.minutosPrevistos
  const maxima = Math.max(...pasos.map((x) => x.speed))
  const salto = Math.max(0, ...pasos.slice(1).map((x, i) => Math.abs(x.speed - pasos[i].speed)))
  const reglas: Record<string, boolean> = {
    duracionEntera: todos((x) => x.duration > 0 && Number.isInteger(x.duration)),
    velocidad: todos((x) => x.speed >= lim.velMin && x.speed <= lim.velMax && unDecimal(x.speed)),
    inclinacion: todos((x) => x.incline! >= 0 && x.incline! <= lim.inclMax && Number.isInteger(x.incline)),
    duracionPrevista: desvio >= 0.9 && desvio <= 1.1,
    calienta:
      !calienta || (pasos[0].intent === 'calentar' && segundos(pasos, 'calentar') >= (p.edad >= 65 ? 480 : 300)),
    enfria: !calienta || (pasos[pasos.length - 1].intent === 'enfriar' && segundos(pasos, 'enfriar') >= 300),
    saltos: salto <= maxima * 0.65,
    arranque: pasos[0].speed <= (p.edad >= 65 ? 3 : 6),
    topeNivel: s.metMax <= s.topeMet + 1e-6,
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
    const fallas = todasLasSesiones.flatMap((u) => {
      const s = de(u, p, lim)
      return fallasDe(s, p, lim, planDe(u.id).calentar !== 'ninguno').map((regla) => `${s.id} ${regla}`)
    })
    expect(fallas).toEqual([])
  })
})

describe('topes de nivel', () => {
  const SEXOS: Sexo[] = ['M', 'F', 'X']

  it.each(SEXOS)(
    'ninguna sesión de ningún plan y nivel pasa el tope de MET (sexo %s, aun midiendo ritmos altos)',
    (sexo) => {
      const personas = [perfil({ sexo }), perfil({ sexo, ritmoCaminar: 7, ritmoTrotar: 12, ritmo5k: 16 })]
      for (const p of personas) {
        for (const u of todasLasSesiones) {
          const s = de(u, p)
          const plan = planDe(u.id)
          const tope = topeMet(u.nivel, sexo, plan.tipo)
          expect({ id: s.id, ok: s.metMax <= tope + 1e-6 }).toEqual({ id: s.id, ok: true })
          if (plan.tipo === 'caminar') {
            for (const x of plano(s.steps)) {
              expect({ id: s.id, ok: metDe(x.speed, x.incline!, false) <= tope + 1e-6 }).toEqual({ id: s.id, ok: true })
              expect(x.speed).toBeLessThanOrEqual(caminarMaximo(p.alturaCm))
            }
          }
        }
      }
    },
  )

  it('una principiante nunca recibe 9 km/h con 10 %, ni nada parecido', () => {
    const p = perfil({ sexo: 'F', ritmoTrotar: 9, ritmo5k: 11 })
    for (const u of todasLasSesiones.filter((x) => x.nivel === 'principiante')) {
      for (const x of plano(de(u, p).steps)) expect(x.speed >= 8.5 && x.incline! >= 5).toBe(false)
    }
  })

  it('los ritmos de referencia dependen del sexo y del nivel', () => {
    const u: Una = { id: 'primeros-pasos', nivel: 'principiante', semana: 12, sesion: 1 }
    const velocidad = (p: PerfilDeEntreno) => plano(de(u, p).steps)[2].speed
    expect(velocidad(perfil({ sexo: 'F', alturaCm: 159 }))).toBeLessThan(
      velocidad(perfil({ sexo: 'M', alturaCm: 171 })),
    )
    const vo2 = (nivel: NivelPlan) =>
      Math.max(...plano(sesionDelPlan('4x4-vo2', nivel, 3, 1, perfil({ sexo: 'M' }), AMPLIA).steps).map((x) => x.speed))
    expect(vo2('avanzado')).toBeGreaterThan(vo2('intermedio'))
  })

  it('un recorte se avisa', () => {
    const s = sesionDelPlan('12-3-30', 'intermedio', 8, 1, perfil({ sexo: 'F', ritmoCaminar: 6 }), AMPLIA)
    expect(s.recortadaPorNivel).toBe(true)
    expect(s.avisos.join()).toContain('tope de tu nivel')
  })
})

describe('dosis de las tablas', () => {
  const semanal = (id: IdPlan, nivel: NivelPlan, semana: number) =>
    tablaDe(id, nivel)
      [semana - 1].map((_, i) => sesionDelPlan(id, nivel, semana, i + 1, perfil(), AMPLIA))
      .filter((s) => !s.plan.opcional)

  it.each(PLANES)(
    '$id no sube más de 25 % por semana y baja en las descargas',
    ({ id, niveles, semanas, descargas }) => {
      for (const nivel of niveles) {
        let mayor = 0
        for (let n = 1; n <= semanas; n += 1) {
          const m = semanal(id, nivel, n).reduce((t, s) => t + minutos(s), 0)
          if (mayor) expect({ id, nivel, n, sube: m / mayor <= 1.25 }).toEqual({ id, nivel, n, sube: true })
          if (descargas.includes(n)) expect(m).toBeLessThan(mayor)
          mayor = Math.max(mayor, m)
        }
      }
    },
  )

  it('quemar grasa llega a 250–300 min por semana', () => {
    const total = (n: number) => semanal('quemar-grasa', 'principiante', n).reduce((t, s) => t + s.minutosPrevistos, 0)
    expect(total(1)).toBeCloseTo(150, 0)
    expect(total(9)).toBeCloseTo(250, 0)
    expect(total(16)).toBeCloseTo(300, 0)
  })

  it('la larga de 10 km y media maratón no sube más de ~10 % por semana', () => {
    for (const id of ['10k', 'media-maraton'] as const)
      for (const nivel of planDe(id).niveles) {
        let mayor = 0
        for (let n = 1; n <= planDe(id).semanas; n += 1) {
          const larga = Math.max(...semanal(id, nivel, n).map((s) => s.minutosPrevistos))
          if (mayor) expect(larga / mayor).toBeLessThanOrEqual(1.125)
          mayor = Math.max(mayor, larga)
        }
      }
  })
})

describe('casos concretos', () => {
  it('primeros pasos: 5 min de calentar, los minutos del NHLBI y 5 de enfriar', () => {
    const s = sesionDelPlan('primeros-pasos', 'principiante', 7, 1, perfil(), AMPLIA)
    expect(minutos(s)).toBe(28)
    expect(s.esfuerzoPrevisto).toBe(5)
    expect(s.plan).toMatchObject({ id: 'primeros-pasos', nivel: 'principiante', semana: 7, sesion: 1 })
  })

  it('el paseo después de comer no lleva calentamiento', () => {
    const s = sesionDelPlan('paseo-comida', 'principiante', 5, 1, perfil(), AMPLIA)
    expect(minutos(s)).toBe(10)
    /* Desde los 65, dos minutos suaves para arrancar. */
    expect(minutos(sesionDelPlan('paseo-comida', 'principiante', 5, 1, perfil({ edad: 70 }), AMPLIA))).toBe(12)
    expect(s.plan.semana).toBe(5)
  })

  it('la cuesta extra del seguimiento sube la cuesta de los tramos de trabajo al caminar', () => {
    const base = sesionDelPlan('cuesta-amable', 'principiante', 3, 1, perfil(), AMPLIA)
    const mas = sesionDelPlan('cuesta-amable', 'principiante', 3, 1, perfil(), AMPLIA, { inclExtra: 1 })
    expect(plano(mas.steps)[2].incline).toBe(plano(base.steps)[2].incline! + 1)
    expect(plano(mas.steps)[0].incline).toBe(plano(base.steps)[0].incline)
  })

  it('la prueba de 5 km dura lo que la persona tarda', () => {
    const s = sesionDelPlan('5k-mejor', 'intermedio', 8, 3, perfil({ ritmo5k: 9 }), AMPLIA)
    expect(plano(s.steps)[2]).toMatchObject({ speed: 9, incline: 1, duration: 2000 })
    /* Un ritmo medido por encima de la referencia del nivel se recorta: primero la cuesta. */
    const rapida = sesionDelPlan('5k-mejor', 'intermedio', 8, 3, perfil({ ritmo5k: 10 }), AMPLIA)
    expect(plano(rapida.steps)[2]).toMatchObject({ speed: 10, incline: 0 })
  })

  it('sin correr permitido, los planes de correr van caminando', () => {
    const s = sesionDelPlan('cero-a-5k', 'principiante', 9, 1, perfil({ correPermitido: false }), AMPLIA)
    expect(s.kmCarrera).toBe(0)
    expect(plano(s.steps).every((x) => x.intent !== 'correr')).toBe(true)
  })

  it('embarazo y menores no pasan de moderado, y embarazo no pasa de 4 %', () => {
    for (const p of [perfil({ embarazo: true }), perfil({ edad: 16 })]) {
      for (const u of todasLasSesiones) {
        const s = de(u, p)
        expect(s.esfuerzoPrevisto).toBeLessThanOrEqual(5)
        if (p.embarazo) expect(plano(s.steps).every((x) => x.incline! <= 4)).toBe(true)
      }
    }
  })

  it('aplica ajustes de ritmo, minutos, zona y topes', () => {
    const base = sesionDelPlan('5k-mejor', 'intermedio', 6, 2, perfil(), AMPLIA)
    const suave = sesionDelPlan('5k-mejor', 'intermedio', 6, 2, perfil(), AMPLIA, { minutos: 0.9, topeZona: 3 })
    expect(suave.minutosPrevistos).toBeCloseTo(15 + (base.minutosPrevistos - 15) * 0.9, 1)
    const enfermo = sesionDelPlan('5k-mejor', 'intermedio', 6, 2, perfil(), AMPLIA, { topeZona: 1, maxMinutos: 20 })
    expect(enfermo.minutosPrevistos).toBe(20)
    expect(enfermo.kmCarrera).toBe(0)
    const corta = sesionDelPlan('10k', 'principiante', 6, 3, perfil(), AMPLIA, { maxKmCarrera: 3 })
    expect(corta.kmCarrera).toBeLessThanOrEqual(3.02)
    const c25k = sesionDelPlan('cero-a-5k', 'principiante', 9, 1, perfil(), AMPLIA, { maxKmCarrera: 1 })
    expect(c25k.avisos.join()).toContain('repetir la semana anterior')
  })

  it('rechaza lo que no existe', () => {
    const p = perfil()
    expect(() => sesionDelPlan('primeros-pasos', 'principiante', 13, 1, p, AMPLIA)).toThrow(RangeError)
    expect(() => sesionDelPlan('primeros-pasos', 'principiante', 1, 6, p, AMPLIA)).toThrow(RangeError)
    expect(() => sesionDelPlan('primeros-pasos', 'avanzado', 1, 1, p, AMPLIA)).toThrow(RangeError)
    expect(() => sesionDelPlan('P1' as IdPlan, 'principiante', 1, 1, p, AMPLIA)).toThrow(RangeError)
    expect(() => sesionDelPlan('primeros-pasos', 'principiante', 1, 1, p, { ...AMPLIA, velMax: NaN })).toThrow(
      RangeError,
    )
  })

  it('la sesión de la app la aplana sin recortar', () => {
    const limites = { ...LIMITES_PRUDENTES, ...AMPLIA, admiteInclinacion: true }
    for (const u of todasLasSesiones) {
      const s = de(u, perfil())
      const { tramos, recortado } = aplanar(s, limites, AMPLIA)
      expect(recortado).toBe(false)
      expect(tramos.map((t) => t.velocidad)).toEqual(plano(s.steps).map((x) => x.speed))
    }
  })

  it('todos los niveles existen en NIVELES', () => {
    for (const p of PLANES) for (const n of p.niveles) expect(NIVELES).toContain(n)
  })
})
