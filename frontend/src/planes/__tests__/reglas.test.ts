import { vo2 } from '@sesion/acsm'

import {
  CRIBADO,
  PLANES,
  PerfilDeEntreno,
  RespuestasCribado,
  SUELTAS,
  SemanaHecha,
  evaluarCribado,
  fcMaxima,
  imc,
  planDe,
  recomendarPlan,
  requisitosQueFaltan,
  ritmosIniciales,
  semanaTrasAusencia,
  sesionesDeLaSemana,
  siguienteAjuste,
  sueltasPara,
  zonasDePulso,
} from '..'
import { TABLAS } from '../catalogo'
import { adaptar, costoPorKmh, normalizarLimites } from '../costo'
import { leerBloques } from '../notacion'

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

const respuestas = (cambios: RespuestasCribado = {}): RespuestasCribado => ({
  ...Object.fromEntries(CRIBADO.map((p) => [p.id, p.id === 'activo'])),
  ...cambios,
})
const verde = evaluarCribado(respuestas())

describe('fisiología', () => {
  it('calcula IMC y FC máxima', () => {
    expect(imc(80, 200)).toBe(20)
    expect([30, 40, 50, 60].map((e) => fcMaxima(e))).toEqual([187, 180, 173, 166])
    expect([30, 40].map((e) => fcMaxima(e, 'F'))).toEqual([180, 171])
  })

  it('da las zonas del ejemplo: 38 años, reposo 66', () => {
    const z = zonasDePulso(perfil(), 66)!
    expect(z.map((x) => x.desde)).toEqual([66, 112, 135, 153, 170])
    expect(z.map((x) => x.hasta)).toEqual([111, 134, 152, 169, null])
  })

  it('sin reposo creíble usa % de la máxima; con betabloqueante o embarazo no da zonas', () => {
    expect(zonasDePulso(perfil({ edad: 40 }))!.map((x) => x.desde)).toEqual([103, 116, 139, 155, 173])
    expect(zonasDePulso(perfil(), 20)).toEqual(zonasDePulso(perfil()))
    expect(zonasDePulso(perfil({ betabloqueante: true }), 60)).toBeNull()
    expect(zonasDePulso(perfil({ embarazo: true }), 60)).toBeNull()
  })

  it('estima ritmos prudentes y respeta los medidos', () => {
    expect(ritmosIniciales(perfil({ nivel: 'nada' }))).toMatchObject({ caminar: 3.5, trotar: 6 })
    expect(ritmosIniciales(perfil({ edad: 70 }))).toMatchObject({ caminar: 3, trotar: null })
    expect(ritmosIniciales(perfil({ edad: 70, ritmoCaminar: 8 })).caminar).toBe(6.5)
    expect(ritmosIniciales(perfil({ correPermitido: false, ritmo5k: 10 }))).toMatchObject({
      trotar: null,
      cincoK: null,
    })
    expect(ritmosIniciales(perfil({ ritmo5k: 11.5 })).trotar).toBeCloseTo(10)
    const medido = ritmosIniciales(perfil({ ritmoCaminar: 5, ritmoTrotar: 8 }))
    expect(medido.cincoK).toBeCloseTo(9.2)
    expect(medido.estimados).toEqual(['cincoK'])
  })
})

describe('equivalencia por costo de oxígeno', () => {
  const lim = (velMax: number, inclMax: number) => ({ velMin: 1, velMax, inclMax })

  it('usa las ecuaciones de la app', () => {
    expect(costoPorKmh(false, 6) * 4).toBeCloseTo(vo2(4, 6) - 3.5)
    expect(costoPorKmh(true, 2) * 10).toBeCloseTo(vo2(10, 2) - 3.5)
  })

  it('reproduce los tres casos calculados', () => {
    const a = adaptar({ kmh: 12, incl: 1, corre: true, zona: 4 }, lim(10, 15))
    expect(a).toMatchObject({ kmh: 10, incl: 5, limitado: false })
    const b = adaptar({ kmh: 4.8, incl: 12, corre: false, zona: 3, velTope: 6.5 }, lim(12, 6))
    expect(b).toMatchObject({ kmh: 6.5, incl: 6, limitado: true })
    const c = adaptar({ kmh: 14, incl: 1, corre: true, zona: 4 }, lim(10, 3))
    expect(c.alcance).toBeCloseTo(0.78, 2)
    expect(c.limitado).toBe(true)
  })

  it('no sube la cuesta más de 4 puntos ni compensa al recuperar', () => {
    expect(adaptar({ kmh: 14, incl: 1, corre: true, zona: 4 }, lim(8, 15)).incl).toBe(5)
    expect(adaptar({ kmh: 3, incl: 5, corre: false, zona: 1 }, lim(8, 0))).toMatchObject({
      kmh: 3,
      incl: 0,
      alargar: 1,
    })
    expect(adaptar({ kmh: 12, incl: 1, corre: true, zona: 4, inclFija: true }, lim(10, 15)).incl).toBe(1)
  })

  it('normaliza los límites a los pasos de la cinta', () => {
    expect(normalizarLimites({ velMin: 0.85, velMax: 10.29, inclMax: 8.7 })).toEqual({
      velMin: 0.9,
      velMax: 10.2,
      inclMax: 8,
    })
  })
})

describe('cribado', () => {
  it('verde, ámbar, ámbar con visto bueno, rojo y fiebre', () => {
    expect(verde).toEqual({ resultado: 'ok', motivos: [], restricciones: [] })
    expect(evaluarCribado(respuestas({ lesion: true })).resultado).toBe('consulta')
    expect(evaluarCribado(respuestas({ lesion: true, vistoBueno: true })).resultado).toBe('solo_suave')
    expect(evaluarCribado(respuestas({ pecho: true, vistoBueno: true })).resultado).toBe('consulta')
    const fiebre = evaluarCribado(respuestas({ fiebre: true }))
    expect(fiebre.resultado).toBe('consulta')
    expect(fiebre.motivos[0]).toContain('descansa')
  })

  it('incompleto no deja entrenar', () => {
    expect(evaluarCribado({ pecho: false }).resultado).toBe('consulta')
  })

  it('guarda las restricciones', () => {
    const r = evaluarCribado(respuestas({ medicina_pulso: true, alimentacion: true, activo: false, vistoBueno: true }))
    expect(r.restricciones).toEqual(['sin_peso', 'sin_pulso', 'sin_fuerte'])
  })
})

describe('recomendar', () => {
  const plan = (cambios: Parameters<typeof perfil>[0], c = verde) => recomendarPlan(perfil(cambios), c).planId
  const corre = { ritmoTrotar: 8, ritmo5k: 9.5 }

  it('elige según objetivo y base', () => {
    expect(plan({ objetivo: 'habito' })).toBe('P1')
    expect(plan({ objetivo: 'peso', nivel: 'poco' })).toBe('P2')
    expect(plan({ objetivo: 'peso', nivel: 'nada' })).toBe('P1')
    expect(plan({ objetivo: 'resistencia', ...corre })).toBe('P4')
    expect(plan({ objetivo: 'cinco_k' })).toBe('P5')
    expect(plan({ objetivo: 'cinco_k', ...corre })).toBe('P6')
    expect(plan({ objetivo: 'vo2', ...corre })).toBe('P7')
    expect(plan({ objetivo: 'mantener' })).toBe('P8')
  })

  it('baja cuando falta un requisito', () => {
    expect(plan({ objetivo: 'cinco_k', nivel: 'poco' })).toBe('P1')
    expect(plan({ objetivo: 'cinco_k', pesoKg: 95 })).toBe('P2')
    expect(plan({ objetivo: 'cinco_k', edad: 67 })).toBe('P2')
    expect(plan({ objetivo: 'cinco_k', correPermitido: false })).toBe('P4')
    expect(plan({ objetivo: 'resistencia', correPermitido: false, minutosPorSesion: 30 })).toBe('P2')
    expect(plan({ objetivo: 'resistencia', nivel: 'regular' })).toBe('P5')
    expect(plan({ objetivo: 'vo2', ...corre, edad: 66 })).toBe('P6')
    expect(plan({ objetivo: 'vo2', ...corre, betabloqueante: true })).toBe('P6')
    expect(plan({ objetivo: 'peso', pesoKg: 50 })).toBe('P1')
    expect(plan({ objetivo: 'vo2', ...corre }, evaluarCribado(respuestas({ activo: false })))).toBe('P1')
  })

  it('protege embarazo, menores y cribado con reservas', () => {
    const suave = evaluarCribado(respuestas({ lesion: true, vistoBueno: true }))
    expect(recomendarPlan(perfil({ objetivo: 'vo2', ...corre }), suave)).toMatchObject({
      planId: 'P1',
      alternativas: ['P10', 'P11'],
    })
    expect(plan({ objetivo: 'peso', embarazo: true })).toBe('P1')
    expect(plan({ objetivo: 'peso', edad: 15 })).toBe('P1')
    expect(plan({ edad: 13 })).toBeNull()
    expect(plan({}, { resultado: 'consulta', motivos: [] })).toBeNull()
    expect(recomendarPlan(perfil(), evaluarCribado(respuestas({ pecho: true }))).razones).toEqual([
      'Molestia en el pecho',
    ])
  })

  it('cada objetivo nuevo llega a su plan con la base que pide', () => {
    expect(plan({ objetivo: 'diez_k', ...corre, minutosPorSesion: 90, diasPorSemana: 4 })).toBe('P18')
    expect(plan({ objetivo: 'diez_k', ...corre, minutosPorSesion: 30 })).not.toBe('P18')
    expect(plan({ objetivo: 'montana', nivel: 'regular', minutosPorSesion: 45 })).toBe('P12')
    expect(plan({ objetivo: 'poco_tiempo', nivel: 'regular' })).toBe('P16')
    expect(plan({ objetivo: 'poco_tiempo', nivel: 'nada' })).toBe('P11')
    expect(plan({ objetivo: 'habito', nivel: 'nada', edad: 70 })).toBe('P10')
  })

  it('todo plan se puede alcanzar, y dice qué falta cuando no', () => {
    const fuerte = perfil({ nivel: 'activo', ...corre, minutosPorSesion: 90, diasPorSemana: 5 })
    expect(PLANES.filter((p) => requisitosQueFaltan(p.id, fuerte, verde).length).map((p) => p.id)).toEqual([])
    expect(requisitosQueFaltan('P6', perfil({ nivel: 'regular' }), verde)).toEqual(['correr ya 5 km'])
    expect(requisitosQueFaltan('P13', perfil({ nivel: 'nada', edad: 70 }), verde)).toHaveLength(2)
    expect(requisitosQueFaltan('P9', perfil({ embarazo: true }), verde)).toHaveLength(1)
    expect(requisitosQueFaltan('P1', perfil({ edad: 13 }), verde)).toHaveLength(1)
  })

  it('con cualquier mezcla de datos, lo recomendado se puede seguir y tras terminarlo no se repite si hay otro', () => {
    const objetivos = [
      'habito',
      'peso',
      'resistencia',
      'cinco_k',
      'diez_k',
      'vo2',
      'montana',
      'poco_tiempo',
      'mantener',
    ] as const
    for (const objetivo of objetivos)
      for (const nivel of ['nada', 'poco', 'regular', 'activo'] as const)
        for (const edad of [16, 30, 70])
          for (const correPermitido of [true, false])
            for (const ritmos of [{}, corre]) {
              const p = perfil({ objetivo, nivel, edad, correPermitido, ...ritmos })
              const { planId } = recomendarPlan(p, verde)
              expect(requisitosQueFaltan(planId!, p, verde)).toEqual([])
              const luego = recomendarPlan(p, verde, planId!)
              expect(requisitosQueFaltan(luego.planId!, p, verde)).toEqual([])
              const hayOtro = planDe(planId!).sigue.some((x) => !requisitosQueFaltan(x, p, verde).length)
              expect(luego.planId !== planId).toBe(hayOtro)
            }
  })

  it('las sesiones sueltas respetan salud, edad y base', () => {
    const ids = (...a: Parameters<typeof sueltasPara>) => sueltasPara(...a).map((x) => x.id)
    const fuerte = perfil({ nivel: 'activo', ...corre })
    expect(ids(fuerte, verde)).toHaveLength(SUELTAS.length)
    expect(new Set(SUELTAS.map((x) => x.id)).size).toBe(SUELTAS.length)
    expect(ids(fuerte, { resultado: 'consulta', motivos: [] })).toEqual([])
    expect(ids(perfil({ nivel: 'poco' }), verde)).not.toContain('doce-tres-treinta')
    expect(ids({ ...fuerte, edad: 70 }, verde)).not.toContain('minuto')
    expect(
      sueltasPara({ ...fuerte, embarazo: true }, verde).every((x) => x.tipo === 'cortas' || x.tipo === 'suaves'),
    ).toBe(true)
    expect(ids(fuerte, null).length).toBeGreaterThanOrEqual(3)
  })

  it('explica y ofrece los demás que puede seguir', () => {
    const r = recomendarPlan(perfil({ objetivo: 'peso', diasPorSemana: 2, correPermitido: false }), verde)
    expect(r.planId).toBe('P2')
    expect(r.alternativas).toEqual(['P1', 'P3', 'P4', 'P8', 'P9', 'P10', 'P11', 'P12', 'P13', 'P14', 'P16'])
    expect(r.razones.join(' ')).toMatch(/sin trote.*4 sesiones por semana y tienes 2 días/)
  })

  it('el sexo no cambia nada', () => {
    for (const objetivo of ['peso', 'cinco_k', 'vo2'] as const) {
      const [m, f] = (['M', 'F'] as const).map((sexo) => recomendarPlan(perfil({ objetivo, sexo, ...corre }), verde))
      expect(m).toEqual(f)
    }
  })
})

describe('seguimiento', () => {
  const semana = (cambios: Partial<SemanaHecha> = {}): SemanaHecha => ({
    planId: 'P2',
    semana: 2,
    minutosPrevistos: 100,
    minutosHechos: 100,
    diferenciaEsfuerzo: 0,
    dolor: 0,
    ...cambios,
  })

  it.each([
    [{ minutosHechos: 80 }, 'subir', 3, 1],
    [{ minutosHechos: 79 }, 'repetir', 2, 1],
    [{ diferenciaEsfuerzo: 2 }, 'repetir', 2, 1],
    [{ minutosHechos: 49 }, 'bajar', 1, 0.95],
    [{ dolor: 4 }, 'bajar', 1, 0.95],
    [{ diferenciaEsfuerzo: 3 }, 'bajar', 1, 0.95],
    [{ sintomas: true }, 'revisar_salud', 2, 1],
    [{ minutosPrevistos: 0 }, 'bajar', 1, 0.95],
    [{ semana: 12 }, 'terminado', 12, 1],
    [{ planId: 'P8', semana: 4 }, 'subir', 5, 1],
  ] as const)('%j → %s', (cambios, accion, siguiente, ritmo) => {
    expect(siguienteAjuste([semana(cambios)])).toMatchObject({ accion, semana: siguiente, ritmo })
  })

  it('empieza en la semana 1 y baja el ritmo a la segunda repetición', () => {
    expect(siguienteAjuste([])).toMatchObject({ semana: 1, ritmo: 1 })
    const r = semana({ minutosHechos: 60 })
    expect(siguienteAjuste([r, r])).toMatchObject({ ritmo: 0.95, ofrecerPlanMasSuave: false })
    expect(siguienteAjuste([r, r, { ...r, ritmo: 0.95 }])).toMatchObject({ ritmo: 0.95, ofrecerPlanMasSuave: true })
  })

  it('sube el ritmo tras dos semanas fáciles, nunca con una descarga cerca', () => {
    const facil = (n: number) => semana({ semana: n, diferenciaEsfuerzo: -2 })
    expect(siguienteAjuste([facil(1), facil(2)]).ritmo).toBe(1.02)
    expect(siguienteAjuste([facil(2), facil(3)]).ritmo).toBe(1)
    expect(siguienteAjuste([facil(4), facil(5)]).ritmo).toBe(1)
    expect(siguienteAjuste([semana({ semana: 1 }), facil(2)]).ritmo).toBe(1)
  })

  it('limita la sesión larga con lo hecho en el último mes', () => {
    expect(siguienteAjuste([semana({ sesionLargaMin: 30 })]).maxMinutos).toBe(36)
    expect(siguienteAjuste([semana({ planId: 'P6', carreraLargaKm: 5 })]).maxKmCarrera).toBe(5.5)
  })

  it('vuelve tras una ausencia', () => {
    const a = { planId: 'P2' as const, semana: 7, ultimaCompletada: 6 }
    expect(semanaTrasAusencia({ ...a, dias: 6 })).toMatchObject({ semana: 7, primeraSesion: {} })
    expect(semanaTrasAusencia({ ...a, dias: 7 })).toMatchObject({
      semana: 6,
      primeraSesion: { ritmo: 0.95, topeZona: 3 },
    })
    expect(semanaTrasAusencia({ ...a, dias: 14 })).toMatchObject({
      semana: 5,
      primeraSesion: { ritmo: 0.9, minutos: 0.9, topeZona: 3 },
      restoDeSemana: { topeZona: 3 },
    })
    expect(semanaTrasAusencia({ ...a, dias: 28 })).toMatchObject({ planId: 'P2', semana: 1, recalibrar: true })
    expect(semanaTrasAusencia({ ...a, semana: 10, dias: 55 }).semana).toBe(5)
    expect(semanaTrasAusencia({ ...a, planId: 'P7', dias: 30 })).toMatchObject({
      planId: 'P4',
      volverA: 'P7',
      semana: 1,
    })
    expect(semanaTrasAusencia({ ...a, dias: 56 })).toMatchObject({ planId: 'P1', semana: 1, cribadoNuevo: true })
  })

  it('tras enfermedad, la primera sesión es muy suave', () => {
    const r = semanaTrasAusencia({ planId: 'P1', semana: 1, ultimaCompletada: 0, dias: 8, porEnfermedad: true })
    expect(r).toMatchObject({ semana: 1, primeraSesion: { topeZona: 1, maxMinutos: 20 } })
    expect(r.mensaje).toContain('sin fiebre')
  })
})

describe('semana y catálogo', () => {
  const orden = (...a: Parameters<typeof sesionesDeLaSemana>) => sesionesDeLaSemana(...a).map((s) => s.sesion)

  it('quita opcionales, luego fáciles, y conserva la larga', () => {
    expect(orden('P1', 8, 5)).toEqual([1, 2, 3, 4])
    expect(orden('P1', 8, 2)).toContain(3)
    expect(orden('P4', 5, 2)).toEqual([3, 4])
    expect(orden('P6', 5, 2)).toEqual([2, 4])
    expect(orden('P7', 8, 3)).toHaveLength(3)
  })

  it('con todas las sesiones no deja dos fuertes seguidas', () => {
    for (const { id, semanas } of PLANES.filter((p) => p.id !== 'P5')) {
      for (let n = 1; n <= semanas; n += 1) {
        const s = sesionesDeLaSemana(id, n, 5)
        expect({ id, n, seguidas: s.some((x, i) => i > 0 && x.fuerte && s[i - 1].fuerte) }).toMatchObject({
          seguidas: ['P8', 'P9'].includes(id) && s.filter((x) => x.fuerte).length > 2,
        })
      }
    }
  })

  it('los metadatos coinciden con la estructura de la fuente', () => {
    const forma = PLANES.map((p) => `${p.id} ${p.semanas}x${p.sesionesPorSemana}+${p.sesionesOpcionales}`)
    expect(forma).toEqual([
      'P1 8x3+1',
      'P2 12x4+1',
      'P3 12x4+0',
      'P4 10x4+0',
      'P5 12x3+0',
      'P6 8x4+0',
      'P7 8x3+1',
      'P8 4x2+1',
      'P9 12x4+0',
      'P10 12x3+0',
      'P11 8x5+0',
      'P12 10x4+0',
      'P13 10x3+0',
      'P14 8x3+0',
      'P15 10x4+0',
      'P16 8x3+0',
      'P17 10x3+0',
      'P18 12x4+0',
      'P19 8x3+0',
      'P20 4x3+0',
    ])
    expect(PLANES.filter((p) => p.requiereRevision).map((p) => p.id)).toEqual([
      'P5',
      'P6',
      'P7',
      'P13',
      'P17',
      'P18',
      'P19',
      'P20',
    ])
    expect(planDe('P5').origen).toBe('propio')
  })

  it('toda la notación se entiende', () => {
    for (const s of Object.values(TABLAS).flat(2)) {
      if (s !== '5km') expect(leerBloques(s)).toHaveLength((s.match(/Z/g) ?? []).length)
    }
  })

  it('no promete kilos ni zonas mágicas', () => {
    expect(JSON.stringify([PLANES, CRIBADO])).not.toMatch(/quema|garantiza|\d ?kg|kilos/i)
  })
})
