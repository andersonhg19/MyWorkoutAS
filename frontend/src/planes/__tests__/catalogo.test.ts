import {
  CRIBADO,
  NIVELES,
  PLANES,
  RespuestasCribado,
  cumpleRequisito,
  evaluarCribado,
  leerEstadoPlan,
  metDe,
  planDe,
  planSiguiente,
  recortarAlTope,
  sesionesDeLaSemana,
  sugerirPlanes,
  topeMet,
} from '..'
import { TABLAS, tablaDe } from '../catalogo'
import { leerBloques, leerDosis } from '../notacion'
import type { IdPlan, NivelPlan, Objetivo } from '../tipos'

const respuestas = (cambios: RespuestasCribado = {}): RespuestasCribado => ({
  ...Object.fromEntries(CRIBADO.map((p) => [p.id, p.id === 'activo'])),
  ...cambios,
})
const verde = evaluarCribado(respuestas())

describe('tablas', () => {
  it('toda la notación se entiende y está en rangos sensatos', () => {
    for (const s of Object.values(TABLAS).flatMap((t) => Object.values(t).flat(2))) {
      if (s === '5km') continue
      const d = leerDosis(s)
      expect({ s, n: d.bloques.length }).toEqual({ s, n: (s.match(/Z/g) ?? []).length })
      expect(d.bloques.length).toBeGreaterThan(0)
      for (const b of d.bloques) {
        expect({ s, ok: b.min > 0 && b.pct >= 50 && b.pct <= 110 && b.incl >= 0 && b.incl <= 14 }).toEqual({
          s,
          ok: true,
        })
      }
    }
  })

  it('cada nivel tiene las semanas del plan y al menos una sesión obligatoria por semana', () => {
    for (const p of PLANES) {
      expect(p.niveles.length).toBeGreaterThan(0)
      for (const n of p.niveles) {
        const t = tablaDe(p.id, n)
        expect({ id: p.id, n, semanas: t.length }).toEqual({ id: p.id, n, semanas: p.semanas })
        for (const semana of t) expect(semana.some((x) => !x.startsWith('?'))).toBe(true)
      }
      for (const d of p.descargas) expect(d).toBeLessThanOrEqual(p.semanas)
    }
  })

  it('las tablas publicadas coinciden con la fuente', () => {
    const minutos = (texto: string) => leerBloques(texto).reduce((t, b) => t + b.min, 0) * leerDosis(texto).veces
    /* NHLBI: 5 → 30 min rápidos, 5 días por semana. */
    const nhlbi = tablaDe('primeros-pasos', 'principiante')
    expect(nhlbi.map((s) => minutos(s[0]))).toEqual([5, 7, 9, 11, 13, 15, 18, 20, 23, 26, 28, 30])
    expect(nhlbi.every((s) => s.length === 5)).toBe(true)
    /* 9 semanas, 3 sesiones; sin calentar ni enfriar: 18:30, 19, 18, 21:30, … 30. */
    const c25k = tablaDe('cero-a-5k', 'principiante')
    expect(c25k.map((s) => s.map(minutos))).toEqual([
      [18.5, 18.5, 18.5],
      [19, 19, 19],
      [15, 15, 15],
      [21.5, 21.5, 21.5],
      [21, 21, 20],
      [24, 23, 25],
      [25, 25, 25],
      [28, 28, 28],
      [30, 30, 30],
    ])
  })
})

describe('catálogo', () => {
  it('los ids son estables y cada plan dice de dónde sale', () => {
    expect(PLANES.map((p) => p.id)).toEqual([
      'primeros-pasos',
      'cuesta-amable',
      'quemar-grasa',
      'intervalos-3-3',
      '4x4-cuesta',
      '12-3-30',
      'paseo-comida',
      'mantener-peso',
      'salud-oms',
      'cero-a-5k',
      'correr-caminar',
      '5k-mejor',
      '10k',
      'media-maraton',
      '4x4-vo2',
      '10x1-cuesta',
      'mochila-en-cuesta',
    ])
    for (const p of PLANES) {
      expect(p.fuentes.length).toBeGreaterThan(0)
      expect(p.fuentes.every((f) => /^https:\/\//.test(f.url))).toBe(true)
      expect(p.adaptacion.length).toBeGreaterThan(20)
      if (p.intensidad === 'vigorosa') expect(p.aviso).toBeTruthy()
    }
    expect(planDe('12-3-30').evidencia).toBe('baja')
    expect(planDe('cero-a-5k').atribucion).toBeUndefined()
    expect(planDe('primeros-pasos').atribucion).toMatch(/National Heart, Lung, and Blood Institute/)
  })

  it('resume la forma de cada plan', () => {
    const forma = PLANES.map((p) => `${p.id} ${p.semanas}s ${p.niveles.map((n) => n[0]).join('')}`)
    expect(forma).toEqual([
      'primeros-pasos 12s p',
      'cuesta-amable 12s pi',
      'quemar-grasa 16s pia',
      'intervalos-3-3 12s pi',
      '4x4-cuesta 12s ia',
      '12-3-30 8s ia',
      'paseo-comida 4s pi',
      'mantener-peso 4s ia',
      'salud-oms 4s ia',
      'cero-a-5k 9s p',
      'correr-caminar 8s pi',
      '5k-mejor 8s ia',
      '10k 8s pi',
      'media-maraton 12s pi',
      '4x4-vo2 8s ia',
      '10x1-cuesta 6s ia',
      'mochila-en-cuesta 8s pi',
    ])
  })

  it('no promete kilos ni zonas mágicas', () => {
    expect(JSON.stringify(PLANES.map(({ nombre, resumen, queEsperar }) => [nombre, resumen, queEsperar]))).not.toMatch(
      /garantiza|kilos|tonifica|zona quemagrasa/i,
    )
  })

  it('chequea requisitos simples', () => {
    const r = planDe('5k-mejor').porNivel.intermedio!.requisito
    expect(cumpleRequisito(r, { correrMin: 30, vecesPorSemana: 3 })).toBe(true)
    expect(cumpleRequisito(r, { correrMin: 20, vecesPorSemana: 3 })).toBe(false)
    expect(cumpleRequisito(r, {})).toBeNull()
    expect(cumpleRequisito(null, {})).toBe(true)
  })
})

describe('niveles de carga', () => {
  it('el tope crece con el nivel y es menor en mujeres', () => {
    for (const tipo of ['caminar', 'correr'] as const) {
      for (const sexo of ['M', 'F', 'X'] as const) {
        const t = NIVELES.map((n) => topeMet(n, sexo, tipo))
        expect(t[0]).toBeLessThan(t[1])
        expect(t[1]).toBeLessThan(t[2])
      }
      for (const n of NIVELES) expect(topeMet(n, 'F', tipo)).toBeLessThan(topeMet(n, 'M', tipo))
    }
  })

  it('9 km/h con 10 % (~13 MET) queda fuera del alcance de quien empieza', () => {
    expect(metDe(9, 10, true)).toBeGreaterThan(13)
    for (const sexo of ['M', 'F', 'X'] as const) {
      for (const tipo of ['caminar', 'correr'] as const) {
        const tope = topeMet('principiante', sexo, tipo)
        const r = recortarAlTope(9, 10, tipo === 'correr', tope)
        expect(metDe(r.kmh, r.incl, tipo === 'correr')).toBeLessThanOrEqual(tope + 1e-9)
        expect(r.recortado).toBe(true)
      }
    }
  })

  it('al recortar caminando baja primero la velocidad; corriendo, primero la cuesta', () => {
    const caminando = recortarAlTope(5, 8, false, 6)
    expect(caminando.incl).toBe(8)
    expect(caminando.kmh).toBeLessThan(5)
    const corriendo = recortarAlTope(8, 6, true, 9)
    expect(corriendo.kmh).toBe(8)
    expect(corriendo.incl).toBeLessThan(6)
  })
})

describe('semana', () => {
  it('quita opcionales primero y conserva la larga', () => {
    const orden = (id: IdPlan, nivel: NivelPlan, s: number, d: number) =>
      sesionesDeLaSemana(id, nivel, s, d).map((x) => x.sesion)
    expect(orden('quemar-grasa', 'principiante', 13, 5)).toEqual([1, 2, 3, 4, 5])
    expect(orden('10k', 'principiante', 2, 3)).toEqual([1, 2, 3])
    expect(orden('10k', 'principiante', 2, 2)).toContain(3)
  })

  it('con todas las sesiones no deja dos fuertes seguidas si se puede evitar', () => {
    for (const p of PLANES) {
      for (const n of p.niveles) {
        for (let s = 1; s <= p.semanas; s += 1) {
          const x = sesionesDeLaSemana(p.id, n, s, 7)
          const fuertes = x.filter((y) => y.fuerte).length
          const seguidas = x.some((y, i) => i > 0 && y.fuerte && x[i - 1].fuerte)
          if (fuertes * 2 <= x.length) expect({ id: p.id, n, s, seguidas }).toEqual({ id: p.id, n, s, seguidas: false })
        }
      }
    }
  })
})

describe('sugerencias', () => {
  const OBJETIVOS: Objetivo[] = [
    'peso',
    'salud',
    'empezar_a_correr',
    'cinco_k',
    'diez_k',
    'media',
    'vo2',
    'mantener',
    'glucosa',
  ]

  it('como mucho un recomendado, primero en la lista y que cumple los filtros', () => {
    for (const objetivo of OBJETIVOS)
      for (const nivel of NIVELES)
        for (const tipo of [undefined, 'caminar', 'correr'] as const)
          for (const sexo of ['M', 'F', 'X'] as const) {
            const r = sugerirPlanes({ objetivo, nivel, tipo, sexo, cribado: verde })
            const recomendados = r.sugerencias.filter((s) => s.recomendado)
            expect(recomendados.length).toBeLessThanOrEqual(1)
            expect(r.porque.length).toBeGreaterThan(10)
            for (const s of r.sugerencias) {
              expect(s.plan.objetivos).toContain(objetivo)
              if (tipo) expect(s.plan.tipo).toBe(tipo)
              expect(s.plan.niveles).toContain(s.nivel)
            }
            if (r.recomendado) {
              expect(r.sugerencias[0]).toBe(r.recomendado)
              expect(r.recomendado.bloqueo).toBeNull()
              expect(r.recomendado.plan.evidencia).not.toBe('baja')
            }
          }
  })

  it('recomienda solo lo que respalda la evidencia', () => {
    const rec = (objetivo: Objetivo, nivel: NivelPlan, tipo?: 'caminar' | 'correr') =>
      sugerirPlanes({ objetivo, nivel, tipo, sexo: 'F' }).recomendado?.plan.id ?? null
    expect(rec('peso', 'principiante')).toBe('primeros-pasos')
    expect(rec('peso', 'intermedio')).toBe('quemar-grasa')
    expect(rec('salud', 'avanzado')).toBe('salud-oms')
    expect(rec('glucosa', 'avanzado')).toBe('paseo-comida')
    expect(rec('vo2', 'principiante')).toBe('intervalos-3-3')
    expect(rec('vo2', 'intermedio')).toBe('4x4-cuesta')
    expect(rec('vo2', 'intermedio', 'correr')).toBe('4x4-vo2')
    expect(rec('empezar_a_correr', 'principiante')).toBe('cero-a-5k')
    expect(rec('cinco_k', 'intermedio')).toBeNull()
    expect(rec('diez_k', 'principiante')).toBeNull()
    expect(rec('media', 'intermedio')).toBeNull()
    expect(rec('mantener', 'principiante')).toBeNull()
    expect(rec('peso', 'intermedio', 'correr')).toBeNull()
  })

  it('el sexo cambia ritmos y topes, no qué se recomienda', () => {
    for (const objetivo of OBJETIVOS) {
      const [m, f] = (['M', 'F'] as const).map((sexo) => sugerirPlanes({ objetivo, sexo }))
      expect(m.recomendado?.plan.id).toEqual(f.recomendado?.plan.id)
      if (m.recomendado && f.recomendado) {
        expect(f.recomendado.ritmos.C).toBeLessThan(m.recomendado.ritmos.C)
        expect(f.recomendado.topeMet).toBeLessThan(m.recomendado.topeMet)
      }
    }
    const correr = sugerirPlanes({ objetivo: 'diez_k', sexo: 'F' }).sugerencias[0]
    expect(correr.porque.join(' ')).toMatch(/fracturas por estrés/)
  })

  it('el cribado solo bloquea', () => {
    const consulta = sugerirPlanes({ sexo: 'M', cribado: evaluarCribado(respuestas({ pecho: true })) })
    expect(consulta.recomendado).toBeNull()
    expect(consulta.sugerencias.every((s) => s.bloqueo)).toBe(true)
    const suave = sugerirPlanes({ sexo: 'F', cribado: evaluarCribado(respuestas({ lesion: true, vistoBueno: true })) })
    for (const s of suave.sugerencias) {
      expect(!!s.bloqueo).toBe(s.plan.tipo === 'correr' || s.plan.intensidad === 'vigorosa')
    }
    expect(suave.recomendado?.plan.id).toBe('primeros-pasos')
    const sinBase = sugerirPlanes({
      objetivo: 'vo2',
      nivel: 'intermedio',
      sexo: 'M',
      cribado: evaluarCribado(respuestas({ activo: false })),
    })
    expect(sinBase.recomendado).toBeNull()
    expect(sinBase.porque).toMatch(/no te conviene/)
    const peso = sugerirPlanes({
      objetivo: 'peso',
      sexo: 'F',
      cribado: evaluarCribado(respuestas({ alimentacion: true })),
    })
    expect(peso.sugerencias.find((s) => s.plan.id === 'quemar-grasa')?.bloqueo).toMatch(/peso/)
    expect(
      sugerirPlanes({ sexo: 'X', edad: 16 }).sugerencias.find((s) => s.plan.tipo === 'correr')?.bloqueo,
    ).toBeTruthy()
  })

  it('sin objetivo lista todo y recomienda lo de salud', () => {
    const r = sugerirPlanes({ sexo: 'X' })
    expect(r.sugerencias).toHaveLength(PLANES.length)
    expect(r.recomendado?.plan.id).toBe('primeros-pasos')
  })

  it('al terminar sugiere el paso siguiente', () => {
    expect(planSiguiente('primeros-pasos', 'principiante', { sexo: 'F' })?.plan.id).toBe('salud-oms')
    expect(planSiguiente('quemar-grasa', 'principiante', { sexo: 'F' })).toMatchObject({
      plan: { id: 'quemar-grasa' },
      nivel: 'intermedio',
    })
  })
})

describe('estado del plan', () => {
  const base = { semana: 2, hechas: [], ultima: '2026-03-02' }
  it('los ids viejos o desconocidos son «sin plan»', () => {
    for (const id of ['P1', 'P20', 'otro', '', 3, null])
      expect(leerEstadoPlan({ ...base, id, nivel: 'principiante' })).toBeNull()
    expect(leerEstadoPlan(null)).toBeNull()
    expect(leerEstadoPlan(undefined)).toBeNull()
  })

  it('pide un nivel del plan y una semana que exista', () => {
    expect(leerEstadoPlan({ ...base, id: 'primeros-pasos', nivel: 'principiante' })).toMatchObject({ semana: 2 })
    expect(leerEstadoPlan({ ...base, id: 'primeros-pasos', nivel: 'avanzado' })).toBeNull()
    expect(leerEstadoPlan({ ...base, id: 'primeros-pasos', nivel: 'principiante', semana: 13 })).toBeNull()
    expect(leerEstadoPlan({ ...base, id: 'salud-oms', nivel: 'intermedio', semana: 13 })).toMatchObject({ semana: 13 })
    expect(leerEstadoPlan({ id: 'primeros-pasos', nivel: 'principiante', semana: 1 })).toBeNull()
  })
})
