import { aplicarProgreso, avanzar, circuitoARutina, empezarPrograma, sesionDeHoy } from '../miFuerza'

const base = () =>
  empezarPrograma({ id: 'primeros-pasos', nivel: 'principiante', lugar: 'casa', implementos: [], empezo: '2026-12-01' })

describe('mi programa de fuerza', () => {
  it('arma la sesión con lo elegido y avanza de sesión y de semana', () => {
    const m = base()
    expect(sesionDeHoy(m)?.ejercicios.length).toBeGreaterThan(0)
    expect(sesionDeHoy({ ...m, id: 'no-existe' })).toBeNull()
    const tres = avanzar(avanzar(avanzar(m)))
    expect(tres).toMatchObject({ semana: 2, sesion: 1, hechas: 3 })
    expect(tres.terminado).toBeUndefined()
  })

  it('al pasar la última semana queda terminado', () => {
    const m = { ...base(), semana: 6, sesion: 3 }
    expect(avanzar(m)).toMatchObject({ semana: 6, terminado: true })
  })

  it('la doble progresión anota la última carga y la nota para la próxima', () => {
    const m = base()
    const s = sesionDeHoy(m)!
    const e = s.ejercicios[0]
    const series = Array.from({ length: e.series }, () =>
      e.ejercicio.tipo === 'tiempo'
        ? { ejercicioId: e.ejercicio.id, segundos: e.segMax }
        : { ejercicioId: e.ejercicio.id, reps: e.repsMax, kg: 4 },
    )
    const r = aplicarProgreso(m, s, series, '2026-12-02')
    const notas = Object.values(r.ultimas ?? {})
    expect(notas).toHaveLength(1)
    expect(notas[0]).toMatchObject({ fecha: '2026-12-02' })
    expect(notas[0].nota).toBeTruthy()
  })

  it('series y semanas de técnica van guiadas; el circuito después se vuelve reloj con pausas', () => {
    expect(circuitoARutina(sesionDeHoy(base())!)).toBeNull()
    expect(circuitoARutina(sesionDeHoy({ ...base(), id: 'circuito-quema' })!)).toBeNull()
    const c = sesionDeHoy({ ...base(), id: 'circuito-quema', semana: 4 })!
    const r = circuitoARutina(c)!
    expect(r.pasos[0].tipo).toBe('calentar')
    expect(r.pasos.at(-1)?.tipo).toBe('enfriar')
    expect(r.pasos.filter((p) => p.tipo === 'trabajo').length).toBe(c.ejercicios.length * c.circuito!.vueltas)
  })
})
