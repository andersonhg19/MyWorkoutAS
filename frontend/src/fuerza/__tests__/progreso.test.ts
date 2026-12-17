import { armarSesion } from '../armar'
import { ejercicioDe } from '../biblioteca'
import {
  ObjetivoSerie,
  RegistroSerie,
  anotarSerie,
  confirmarSesion,
  incrementoKg,
  kcalNetas,
  kcalNetasSesion,
  nuevaSesion,
  reglaDolor,
  sesionCuenta,
  sesionesQueCuentan,
  sugerirSiguiente,
  tipoDeCarga,
} from '../progreso'

const OBJ: ObjetivoSerie = { series: 3, repsMin: 8, repsMax: 12, rir: 2 }
const series = (id: string, reps: number[], extra: Partial<RegistroSerie> = {}): RegistroSerie[] =>
  reps.map((r) => ({ ejercicioId: id, reps: r, ...extra }))

describe('doble progresión', () => {
  it('sube la carga cuando todas las series llegan al tope con la reserva pedida', () => {
    const s = sugerirSiguiente('sentadilla-goblet', OBJ, series('sentadilla-goblet', [12, 12, 12], { kg: 10, rir: 2 }))
    expect(s.accion).toBe('subir_carga')
    expect(s.kg).toBe(12)
    const banca = sugerirSiguiente('press-banca-barra', OBJ, series('press-banca-barra', [12, 12, 13], { kg: 40 }))
    expect(banca.kg).toBe(42.5)
  })

  it('mantiene si falta una serie al tope, si faltan series o si fue al fallo', () => {
    expect(
      sugerirSiguiente('sentadilla-goblet', OBJ, series('sentadilla-goblet', [12, 12, 10], { kg: 10 })).accion,
    ).toBe('mantener')
    expect(sugerirSiguiente('sentadilla-goblet', OBJ, series('sentadilla-goblet', [12, 12], { kg: 10 })).accion).toBe(
      'mantener',
    )
    expect(
      sugerirSiguiente('sentadilla-goblet', OBJ, series('sentadilla-goblet', [12, 12, 12], { kg: 10, rir: 0 })).accion,
    ).toBe('mantener')
    expect(sugerirSiguiente('sentadilla-goblet', OBJ, []).accion).toBe('mantener')
  })

  it('con el peso del cuerpo sube de peldaño si la persona tiene con qué', () => {
    const s = sugerirSiguiente('flexion-rodillas', OBJ, series('flexion-rodillas', [12, 12, 12]))
    expect(s).toMatchObject({ accion: 'subir_peldano', ejercicioId: 'flexion' })
    const sinSilla = sugerirSiguiente('flexion', OBJ, series('flexion', [12, 12, 12]), { implementos: [] })
    expect(sinSilla.accion).toBe('mas_reps')
    const banda = sugerirSiguiente('remo-banda', { ...OBJ }, series('remo-banda', [12, 12, 12]), {
      implementos: ['banda'],
    })
    expect(banda.accion).toBe('subir_carga')
    const pallof = sugerirSiguiente('lenador', OBJ, series('lenador', [12, 12, 12]), { usado: 'banda' })
    expect(pallof.accion).toBe('subir_carga')
    expect(pallof.kg).toBeUndefined()
  })

  it('baja si la mayoría queda por debajo del mínimo', () => {
    expect(
      sugerirSiguiente('sentadilla-goblet', OBJ, series('sentadilla-goblet', [6, 5, 8], { kg: 12 })),
    ).toMatchObject({ accion: 'bajar_carga', kg: 10 })
    expect(sugerirSiguiente('flexion', OBJ, series('flexion', [4, 3, 3]))).toMatchObject({
      accion: 'bajar_peldano',
      ejercicioId: 'flexion-rodillas',
    })
  })

  it('por tiempo usa los segundos', () => {
    const o = { series: 2, repsMin: 0, repsMax: 0, rir: 2, segMin: 20, segMax: 30 }
    const s = sugerirSiguiente('plancha', o, [
      { ejercicioId: 'plancha', segundos: 30 },
      { ejercicioId: 'plancha', segundos: 32 },
    ])
    expect(s).toMatchObject({ accion: 'subir_peldano', ejercicioId: 'hueco' })
  })

  it('el dolor manda: más de 5/10 baja de peldaño o de carga', () => {
    expect(sugerirSiguiente('sentadilla', OBJ, series('sentadilla', [12, 12, 12], { dolor: 6 }))).toMatchObject({
      accion: 'bajar_peldano',
      ejercicioId: 'sentadilla-caja',
    })
    expect(sugerirSiguiente('prensa', OBJ, series('prensa', [12, 12, 12], { dolor: 7, kg: 50 }))).toMatchObject({
      accion: 'bajar_carga',
      kg: 40,
    })
    expect(reglaDolor(3, true)).toBe('seguir')
    expect(reglaDolor(4, false)).toBe('bajar_peldano')
    expect(reglaDolor(6, true)).toBe('bajar_peldano')
    expect(reglaDolor(9, true)).toBe('consultar')
    expect(() => sugerirSiguiente('nada', OBJ, [])).toThrow()
  })

  it('incrementos por implemento y región', () => {
    expect(incrementoKg(ejercicioDe('sentadilla-barra')!)).toBe(5)
    expect(incrementoKg(ejercicioDe('press-banca-barra')!)).toBe(2.5)
    expect(incrementoKg(ejercicioDe('curl-mancuernas')!)).toBe(1)
    expect(incrementoKg(ejercicioDe('sentadilla-goblet')!, 'kettlebell')).toBe(4)
    expect(incrementoKg(ejercicioDe('flexion')!)).toBe(0)
    expect(tipoDeCarga(ejercicioDe('jalon-polea')!)).toBe('maquina')
    expect(tipoDeCarga(ejercicioDe('almeja-minibanda')!)).toBe('banda')
  })
})

describe('sesiones y calorías', () => {
  it('una sesión solo cuenta si la persona la confirma', () => {
    let r = nuevaSesion({ programaId: 'primeros-pasos', semana: 1, sesion: 1, fecha: '2026-12-16', minutos: 60 })
    expect(sesionCuenta(r)).toBe(false)
    expect(sesionCuenta(confirmarSesion(r))).toBe(false)
    r = anotarSerie(r, { ejercicioId: 'sentadilla', reps: 10 })
    expect(sesionCuenta(r)).toBe(false)
    const ok = confirmarSesion(r)
    expect(sesionCuenta(ok)).toBe(true)
    expect(sesionesQueCuentan([r, ok])).toEqual([ok])
  })

  it('kcal netas = (MET - 1) × kg × horas, marcadas como estimadas', () => {
    expect(kcalNetas(3.5, 80, 30)).toEqual({ kcal: 100, estimado: true })
    expect(kcalNetas(0.5, 80, 30).kcal).toBe(0)
    const s = armarSesion({
      programa: 'primeros-pasos',
      nivel: 'principiante',
      implementos: ['silla'],
      semana: 4,
      sesion: 1,
    })
    const k = kcalNetasSesion(s, 80)
    expect(k.estimado).toBe(true)
    expect(k.kcal).toBeGreaterThan(20)
    expect(k.kcal).toBeLessThan(400)
    expect(kcalNetasSesion(s, 80, s.minutos * 2).kcal).toBeGreaterThan(k.kcal)
    const c = armarSesion({ programa: 'circuito-quema', nivel: 'intermedio', implementos: [], semana: 4, sesion: 1 })
    expect(kcalNetasSesion(c, 80).kcal).toBe(kcalNetas(6, 80, c.minutos).kcal)
    const conPesas = armarSesion({
      programa: 'circuito-quema',
      nivel: 'intermedio',
      implementos: ['mancuernas', 'banda', 'minibanda'],
      semana: 4,
      sesion: 1,
    })
    if (conPesas.ejercicios.some((x) => !x.ejercicio.implementos.some((alt) => alt.length === 0))) {
      expect(kcalNetasSesion(conPesas, 80).kcal).toBe(kcalNetas(5, 80, conPesas.minutos).kcal)
    }
  })
})
