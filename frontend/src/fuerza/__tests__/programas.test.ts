import { alternativasDe, armarSesion, faseDe, minutosDe, plantillaDe, sugerirProgramas } from '../armar'
import { BIBLIOTECA, puedeHacerse } from '../biblioteca'
import { PROGRAMAS, Programa, programaDe } from '../programas'
import type { Implemento, Lugar, NivelPersona } from '../tipos'

const todos = (p: Programa, lugar: Lugar): Implemento[] => {
  const i = p.implementos[lugar]!
  return [...i.minimos, ...i.opcionales]
}
const semanasDe = (p: Programa) => Array.from({ length: p.semanas }, (_, i) => i + 1)
const sesionesDe = (p: Programa) => Array.from({ length: p.diasPorSemana }, (_, i) => i + 1)

describe('catálogo de programas', () => {
  it('entre 8 y 20 programas con ids únicos', () => {
    expect(PROGRAMAS.length).toBeGreaterThanOrEqual(8)
    expect(PROGRAMAS.length).toBeLessThanOrEqual(20)
    expect(new Set(PROGRAMAS.map((p) => p.id)).size).toBe(PROGRAMAS.length)
    expect(programaDe('nada')).toBeUndefined()
  })

  it('cada programa está citado y es coherente', () => {
    for (const p of PROGRAMAS) {
      expect(p.fuentes.length).toBeGreaterThan(0)
      for (const f of p.fuentes) {
        expect(f.cita.length).toBeGreaterThan(20)
        expect(f.url).toMatch(/^https:\/\//)
      }
      expect(p.evidenciaTexto.length).toBeGreaterThan(20)
      expect(p.adaptacion.length).toBeGreaterThan(10)
      expect(p.lugares.length).toBeGreaterThan(0)
      for (const l of p.lugares) expect(p.implementos[l]).toBeDefined()
      for (const n of p.niveles) expect(p.dosis[n]).toBeDefined()
      for (const s of p.sigue) expect(programaDe(s)).toBeDefined()
      for (const w of p.descargas) expect(w).toBeLessThanOrEqual(p.semanas)
      for (const n of p.niveles) expect(p.faseTecnica[n] ?? 0).toBeLessThan(p.semanas)
      expect(p.diasMinimos).toBeLessThanOrEqual(p.diasPorSemana)
      expect(p.minutos[0]).toBeLessThanOrEqual(p.minutos[1])
      if (p.formato === 'circuito') for (const n of p.niveles) expect(p.circuito?.[n]).toBeDefined()
      for (const s of p.sesiones) {
        expect(s.huecos.length).toBeGreaterThan(2)
        for (const h of s.huecos)
          for (const pat of h.patrones) expect(BIBLIOTECA.some((e) => e.patron === pat)).toBe(true)
      }
      for (const d of Object.values(p.dosis)) {
        for (const r of Object.values(d!)) {
          expect(r.repsMin).toBeLessThanOrEqual(r.repsMax)
          expect(r.series).toBeGreaterThanOrEqual(2)
          expect(r.rir).toBeGreaterThanOrEqual(0)
        }
      }
    }
  })

  it('cubre principiante en casa, gimnasio, rodilla y todos los objetivos pedidos', () => {
    const objetivos = new Set(PROGRAMAS.flatMap((p) => p.objetivos))
    for (const o of ['cuerpo_completo', 'pierna_gluteo', 'tren_superior', 'core', 'fuerza', 'quema'] as const) {
      expect(objetivos.has(o)).toBe(true)
    }
    for (const lugar of ['casa', 'gimnasio'] as const)
      for (const nivel of ['principiante', 'intermedio', 'avanzado'] as const)
        expect(PROGRAMAS.some((p) => p.lugares.includes(lugar) && p.niveles.includes(nivel))).toBe(true)
  })
})

describe('armar sesiones', () => {
  it('cada programa genera sesiones válidas en cada lugar, nivel, semana y sesión con todas sus herramientas', () => {
    for (const p of PROGRAMAS)
      for (const lugar of p.lugares)
        for (const nivel of p.niveles)
          for (const semana of semanasDe(p))
            for (const sesion of sesionesDe(p)) {
              const implementos = todos(p, lugar)
              const s = armarSesion({ programa: p, nivel, implementos, semana, sesion, lugar })
              expect(s.ejercicios.length).toBeGreaterThan(2)
              expect(s.avisos.join(' ')).not.toMatch(/Sin ejercicio/)
              for (const x of s.ejercicios) {
                expect(puedeHacerse(x.ejercicio, implementos)).toBe(true)
                expect(x.hueco.patrones).toContain(x.ejercicio.patron)
                expect(x.series).toBeGreaterThanOrEqual(1)
                expect(x.repsMin).toBeLessThanOrEqual(x.repsMax)
                expect(x.alternativas.every((a) => a.id !== x.ejercicio.id)).toBe(true)
                if (p.rodillaMax === 'media') expect(x.ejercicio.rodilla).not.toBe('alta')
              }
              expect(new Set(s.ejercicios.map((x) => x.ejercicio.id)).size).toBe(s.ejercicios.length)
              expect(s.minutos).toBeGreaterThan(5)
            }
  })

  it('con solo los implementos mínimos también llena todos los huecos', () => {
    for (const p of PROGRAMAS)
      for (const lugar of p.lugares)
        for (const nivel of p.niveles)
          for (const semana of [1, p.semanas])
            for (const sesion of sesionesDe(p)) {
              const s = armarSesion({ programa: p, nivel, implementos: p.implementos[lugar]!.minimos, semana, sesion })
              expect(s.avisos.join(' ')).not.toMatch(/Sin ejercicio/)
            }
  })

  it('los programas que lo declaran funcionan solo con el peso del cuerpo', () => {
    const declarados = PROGRAMAS.filter((p) => p.soloCuerpo)
    expect(declarados.length).toBeGreaterThanOrEqual(4)
    for (const p of declarados)
      for (const nivel of p.niveles as NivelPersona[])
        for (const semana of semanasDe(p))
          for (const sesion of sesionesDe(p)) {
            const s = armarSesion({ programa: p.id, nivel, implementos: [], semana, sesion, lugar: 'casa' })
            expect(s.avisos.join(' ')).not.toMatch(/Sin ejercicio/)
            for (const x of s.ejercicios) expect(x.ejercicio.implementos.some((alt) => alt.length === 0)).toBe(true)
          }
  })

  it('rota las plantillas A/B entre semanas y marca fase técnica y descarga', () => {
    const p = programaDe('primeros-pasos')!
    expect([1, 2, 3].map((n) => plantillaDe(p, 1, n).id)).toEqual(['A', 'B', 'A'])
    expect([1, 2, 3].map((n) => plantillaDe(p, 2, n).id)).toEqual(['B', 'A', 'B'])
    expect(faseDe(p, 'principiante', 1)).toBe('tecnica')
    expect(faseDe(p, 'principiante', 4)).toBe('normal')
    const tecnica = armarSesion({
      programa: p,
      nivel: 'principiante',
      implementos: ['silla', 'banda', 'colchoneta'],
      semana: 1,
      sesion: 1,
    })
    expect(tecnica.fase).toBe('tecnica')
    expect(tecnica.ejercicios.every((x) => x.rir >= 3)).toBe(true)
    expect(tecnica.ejercicios.every((x) => x.ejercicio.nivel <= 2)).toBe(true)
    const g = programaDe('pierna-gluteo')!
    const normal = armarSesion({
      programa: g,
      nivel: 'intermedio',
      implementos: todos(g, 'casa'),
      semana: 7,
      sesion: 1,
    })
    const descarga = armarSesion({
      programa: g,
      nivel: 'intermedio',
      implementos: todos(g, 'casa'),
      semana: 8,
      sesion: 1,
    })
    expect(descarga.fase).toBe('descarga')
    expect(descarga.ejercicios[0].series).toBeLessThan(normal.ejercicios[0].series)
    expect(descarga.ejercicios[0].rir).toBe(normal.ejercicios[0].rir + 1)
  })

  it('el bloque de rodilla empieza con isométricos y cuidar la rodilla nunca da cargas altas', () => {
    const p = programaDe('torso-rodilla-amable')!
    const inicio = armarSesion({
      programa: p,
      nivel: 'principiante',
      implementos: ['banda', 'silla'],
      semana: 1,
      sesion: 1,
    })
    expect(inicio.ejercicios.some((x) => x.ejercicio.patron === 'cuadriceps')).toBe(true)
    const luego = armarSesion({
      programa: p,
      nivel: 'intermedio',
      implementos: todos(p, 'gimnasio'),
      semana: 6,
      sesion: 1,
    })
    expect(luego.ejercicios.some((x) => ['sentadilla', 'unilateral', 'cuadriceps'].includes(x.ejercicio.patron))).toBe(
      true,
    )
    for (const prog of PROGRAMAS)
      for (const nivel of prog.niveles) {
        const s = armarSesion({
          programa: prog,
          nivel,
          implementos: todos(prog, prog.lugares[0]),
          semana: prog.semanas,
          sesion: 1,
          cuidarRodilla: true,
        })
        for (const x of s.ejercicios) expect(x.ejercicio.rodilla).not.toBe('alta')
      }
  })

  it('respeta lo que el programa prefiere (barra) y lo que la persona elige', () => {
    const s = armarSesion({
      programa: 'fuerza-barra',
      nivel: 'principiante',
      implementos: todos(programaDe('fuerza-barra')!, 'gimnasio'),
      semana: 5,
      sesion: 1,
      lugar: 'gimnasio',
    })
    expect(s.ejercicios[0].ejercicio.id).toBe('sentadilla-barra')
    const m = armarSesion({
      programa: 'maquinas-gimnasio',
      nivel: 'principiante',
      implementos: todos(programaDe('maquinas-gimnasio')!, 'gimnasio'),
      semana: 3,
      sesion: 1,
    })
    expect(m.ejercicios[0].ejercicio.id).toBe('prensa')
    const base = armarSesion({
      programa: 'primeros-pasos',
      nivel: 'principiante',
      implementos: ['silla'],
      semana: 4,
      sesion: 1,
    })
    const clave = base.ejercicios[0].clave
    const cambio = base.ejercicios[0].alternativas[0]
    const otra = armarSesion({
      programa: 'primeros-pasos',
      nivel: 'principiante',
      implementos: ['silla'],
      semana: 4,
      sesion: 1,
      elegidos: { [clave]: cambio.id },
    })
    expect(otra.ejercicios[0].ejercicio.id).toBe(cambio.id)
  })

  it('evitar el suelo cambia los ejercicios tumbados cuando hay alternativa', () => {
    const p = programaDe('primeros-pasos')!
    const con = armarSesion({ programa: p, nivel: 'principiante', implementos: CASA, semana: 4, sesion: 1 })
    const sin = armarSesion({
      programa: p,
      nivel: 'principiante',
      implementos: CASA,
      semana: 4,
      sesion: 1,
      evitarSuelo: true,
    })
    expect(sin.ejercicios.filter((x) => x.ejercicio.enSuelo).length).toBeLessThanOrEqual(
      con.ejercicios.filter((x) => x.ejercicio.enSuelo).length,
    )
    expect(sin.ejercicios.find((x) => x.hueco.rol === 'core')?.ejercicio.enSuelo).toBe(false)
  })

  it('circuito: formato, tiempo y técnica primero', () => {
    const p = programaDe('circuito-quema')!
    const t = armarSesion({ programa: p, nivel: 'principiante', implementos: [], semana: 1, sesion: 1 })
    expect(t.formato).toBe('series')
    const c = armarSesion({ programa: p, nivel: 'intermedio', implementos: [], semana: 3, sesion: 1 })
    expect(c.formato).toBe('circuito')
    expect(c.minutos).toBe(minutosDe(c.ejercicios, c.circuito))
    expect(c.minutos).toBeGreaterThanOrEqual(15)
    expect(c.minutos).toBeLessThanOrEqual(40)
  })

  it('nivel fuera del programa usa el más cercano y avisa; programa desconocido lanza error', () => {
    const s = armarSesion({
      programa: 'empuje-traccion-pierna',
      nivel: 'principiante',
      implementos: todos(programaDe('empuje-traccion-pierna')!, 'gimnasio'),
      semana: 1,
      sesion: 1,
    })
    expect(s.avisos.join(' ')).toMatch(/avanzado/)
    expect(() =>
      armarSesion({ programa: 'nada', nivel: 'principiante', implementos: [], semana: 1, sesion: 1 }),
    ).toThrow()
  })

  it('alternativas del mismo patrón con las herramientas elegidas', () => {
    const alt = alternativasDe('sentadilla-goblet', ['silla', 'banda'])
    expect(alt.length).toBeGreaterThan(0)
    for (const e of alt) {
      expect(e.patron).toBe('sentadilla')
      expect(puedeHacerse(e, ['silla', 'banda'])).toBe(true)
    }
    expect(alternativasDe('no-existe', [])).toEqual([])
    expect(
      alternativasDe('sentadilla', ['barra', 'rack'], { cuidarRodilla: true }).every((e) => e.rodilla !== 'alta'),
    ).toBe(true)
  })
})

const CASA: Implemento[] = ['silla', 'colchoneta', 'banda', 'minibanda', 'mancuernas']

describe('sugerir programas', () => {
  it('filtra por lugar, nivel y objetivo', () => {
    const r = sugerirProgramas({ lugar: 'gimnasio', nivel: 'avanzado', sexo: 'X' })
    expect(r.programas.length).toBeGreaterThan(0)
    for (const p of r.programas) {
      expect(p.lugares).toContain('gimnasio')
      expect(p.niveles).toContain('avanzado')
    }
    const o = sugerirProgramas({ objetivo: 'quema', sexo: 'F' })
    expect(o.programas.every((p) => p.objetivos.includes('quema'))).toBe(true)
  })

  it('el sexo solo cambia el orden, nunca qué programas aparecen', () => {
    for (const nivel of [undefined, 'principiante', 'intermedio', 'avanzado'] as const) {
      const ids = (sexo: 'M' | 'F' | 'X') =>
        sugerirProgramas({ nivel, sexo })
          .programas.map((p) => p.id)
          .sort()
      expect(ids('F')).toEqual(ids('M'))
      expect(ids('F')).toEqual(ids('X'))
    }
    const brazos = sugerirProgramas({ objetivo: 'tren_superior', sexo: 'F' })
    expect(brazos.recomendado).toBe('tren-superior')
    const gluteo = sugerirProgramas({ objetivo: 'pierna_gluteo', sexo: 'M' })
    expect(gluteo.recomendado).toBe('pierna-gluteo')
  })

  it('recomienda uno solo cuando hay criterio', () => {
    expect(sugerirProgramas({ sexo: 'X' }).recomendado).toBeNull()
    expect(sugerirProgramas({ sexo: 'F' }).programas.length).toBe(PROGRAMAS.length)
    expect(sugerirProgramas({ nivel: 'principiante', lugar: 'casa', sexo: 'F' }).recomendado).toBe('primeros-pasos')
    expect(sugerirProgramas({ nivel: 'intermedio', cuidarRodilla: true, sexo: 'M' }).recomendado).toBe(
      'torso-rodilla-amable',
    )
    expect(sugerirProgramas({ objetivo: 'calistenia', lugar: 'gimnasio', sexo: 'X' }).recomendado).toBeNull()
  })
})
