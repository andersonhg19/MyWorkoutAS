import { duracionRutina } from '@rutinas'

import {
  EJERCICIOS,
  PREFERENCIAS_INICIALES,
  Preferencias,
  aRutina,
  armarRutina,
  dosisPara,
  duracionBloque,
  ejercicio,
  posibles,
  preferenciasIniciales,
} from '..'

const p = (x: Partial<Preferencias> = {}): Preferencias => ({ ...PREFERENCIAS_INICIALES, ...x })

describe('catálogo', () => {
  it('ids únicos y textos completos', () => {
    expect(new Set(EJERCICIOS.map((e) => e.id)).size).toBe(EJERCICIOS.length)
    for (const e of EJERCICIOS) {
      expect(e.nombre.length).toBeGreaterThan(3)
      expect(e.como.length).toBeGreaterThan(10)
      expect(e.necesita.length).toBeGreaterThan(0)
    }
    expect(ejercicio('rueda')?.necesita[0]).toEqual(['rueda', 'colchoneta'])
    expect(ejercicio('nada')).toBeUndefined()
  })
})

describe('filtro', () => {
  it('cuidando la rodilla no hay nada que la cargue ni tren inferior si no se pidió', () => {
    const hay = posibles(p())
    expect(hay.some((e) => e.rodilla === 'si')).toBe(false)
    expect(hay.some((e) => e.region === 'inferior')).toBe(false)
    expect(hay.some((e) => e.region === 'core')).toBe(true)
  })
  it('sin implementos solo queda el peso del cuerpo', () => {
    const hay = posibles(p({ implementos: [] }))
    expect(hay.length).toBeGreaterThan(0)
    expect(hay.every((e) => e.necesita.some((a) => a.length === 0))).toBe(true)
  })
  it('la rueda necesita también la colchoneta; las alternativas valen', () => {
    expect(posibles(p({ implementos: ['rueda'], nivel: 4 })).some((e) => e.id === 'rueda')).toBe(false)
    expect(posibles(p({ implementos: ['rueda', 'colchoneta'], nivel: 4 })).some((e) => e.id === 'rueda')).toBe(true)
    expect(posibles(p({ implementos: ['banda', 'colchoneta'], nivel: 3 })).some((e) => e.id === 'bicho-peso')).toBe(
      true,
    )
  })
  it('nivel: hasta uno por encima', () => {
    expect(posibles(p({ nivel: 1 })).every((e) => e.nivel <= 2)).toBe(true)
    expect(posibles(p({ nivel: 3 })).some((e) => e.nivel === 4)).toBe(true)
  })
  it('con tren inferior y sin cuidar rodilla aparecen sentadillas', () => {
    const hay = posibles(p({ regiones: ['inferior'], cuidarRodilla: false, nivel: 3 }))
    expect(hay.some((e) => e.patron === 'sentadilla')).toBe(true)
  })
})

describe('rutina', () => {
  it('superior + core + cardio en 30 min: equilibrada, cabe y no repite', () => {
    const r = armarRutina(p(), '2026-12-15')
    const ids = r.bloques.map((b) => b.ejercicio.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(r.bloques.some((b) => b.ejercicio.patron === 'empujeH')).toBe(true)
    expect(r.bloques.some((b) => b.ejercicio.patron === 'traccionH')).toBe(true)
    expect(r.bloques.some((b) => b.ejercicio.region === 'core')).toBe(true)
    expect(r.cardio).toBeGreaterThan(5)
    const fuerza = r.bloques.reduce((a, b) => a + duracionBloque(b), 0) / 60
    expect(r.calentar + fuerza + r.cardio + r.enfriar).toBeLessThanOrEqual(31)
    expect(r.grupos).toContain('Cardio')
    expect(r.bloques.every((b) => b.ejercicio.rodilla !== 'si')).toBe(true)
  })
  it('la misma fecha da la misma rutina; otra fecha o lo de la última vez la cambia', () => {
    const a = armarRutina(p(), '2026-12-15').bloques.map((b) => b.ejercicio.id)
    expect(armarRutina(p(), '2026-12-15').bloques.map((b) => b.ejercicio.id)).toEqual(a)
    const evitar = armarRutina(p(), '2026-12-15', a).bloques.map((b) => b.ejercicio.id)
    expect(evitar).not.toEqual(a)
  })
  it('más nivel: más series; poco tiempo: menos bloques', () => {
    const n1 = armarRutina(p({ nivel: 1, minutos: 45 }), 'x')
    const n5 = armarRutina(p({ nivel: 5, minutos: 45 }), 'x')
    expect(Math.max(...n5.bloques.map((b) => b.series))).toBeGreaterThan(Math.max(...n1.bloques.map((b) => b.series)))
    expect(armarRutina(p({ minutos: 15 }), 'x').bloques.length).toBeLessThan(
      armarRutina(p({ minutos: 60 }), 'x').bloques.length,
    )
  })
  it('solo cardio: todo el tiempo libre es cardio', () => {
    const r = armarRutina(p({ regiones: ['cardio'] }), 'x')
    expect(r.bloques).toHaveLength(0)
    expect(r.cardio).toBe(22)
  })
  it('se pasa al reproductor con series, descansos y tiempo total', () => {
    const r = armarRutina(p(), '2026-12-15')
    const rutina = aRutina(r)
    expect(rutina.pasos.filter((x) => x.tipo === 'trabajo').length).toBe(
      r.bloques.reduce((a, b) => a + b.series, 0) + 1,
    )
    expect(rutina.pasos.find((x) => x.tipo === 'trabajo')?.como).toMatch(/repeticiones|s(\s|$)|por lado/)
    expect(duracionRutina(rutina) / 60).toBeGreaterThan(20)
    expect(rutina.resumen).toContain('Cardio')
    const vacia = aRutina(armarRutina(p({ regiones: ['cardio'], minutos: 20 }), 'x'))
    expect(vacia.met).toBe(4)
  })
})

it('nunca menos de 2 series por ejercicio, en ningún nivel ni tiempo', () => {
  for (const nivel of [1, 2, 3, 4, 5] as const)
    for (const minutos of [15, 20, 30, 45, 60])
      for (const b of armarRutina(p({ nivel, minutos }), 'x').bloques) expect(b.series).toBeGreaterThanOrEqual(2)
})

describe('fuerza según el sexo', () => {
  it('en mujeres: todo el cuerpo de entrada, piernas primero, menos descanso y más repeticiones al inicio', () => {
    const f = preferenciasIniciales('F')
    expect(f.regiones).toContain('inferior')
    expect(f.cuidarRodilla).toBe(false)
    expect(preferenciasIniciales('M').regiones).not.toContain('inferior')
    expect(dosisPara(1, 'F')).toMatchObject({ descanso: 45, reps: 14 })
    expect(dosisPara(5, 'F')).toMatchObject({ descanso: 75, reps: 10 })
    expect(dosisPara(1, 'M')).toMatchObject({ descanso: 60, reps: 12 })
    const r = armarRutina({ ...f, minutos: 30, nivel: 1 }, '2026-12-16')
    expect(r.bloques[0].ejercicio.region).toBe('inferior')
    expect(r.bloques.every((b) => b.descanso === 45)).toBe(true)
  })
})
