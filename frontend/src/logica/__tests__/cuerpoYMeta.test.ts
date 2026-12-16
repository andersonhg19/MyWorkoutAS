import { RUTINAS, duracionRutina, kcalRutina, pasoEn, rutina, sugerida } from '@rutinas'

import {
  cinturaEstatura,
  imc,
  largoA,
  largoDesde,
  leerNumero,
  pesoA,
  pesoDesde,
  pesoSano,
  primeraYUltima,
  ritmoSemanal,
  tramoImc,
  unidadLargo,
  unidadPeso,
  uno,
} from '@logica/cuerpo'
import { textoDeError } from '@logica/errores'
import { hechoDe, parteDe, pasosDe, textoMeta, zancadaM } from '@logica/meta'
import { reducir } from '@utils/dispositivo'

describe('cuerpo', () => {
  it('convierte unidades ida y vuelta', () => {
    expect(pesoA(100, 'imperial')).toBeCloseTo(220.46, 1)
    expect(pesoDesde(pesoA(83, 'imperial'), 'imperial')).toBeCloseTo(83)
    expect(pesoA(83, 'metrico')).toBe(83)
    expect(pesoDesde(83, 'metrico')).toBe(83)
    expect(largoA(254, 'imperial')).toBeCloseTo(100)
    expect(largoDesde(10, 'imperial')).toBeCloseTo(25.4)
    expect(largoA(90, 'metrico')).toBe(90)
    expect(largoDesde(90, 'metrico')).toBe(90)
    expect([unidadPeso('metrico'), unidadPeso('imperial'), unidadLargo('metrico'), unidadLargo('imperial')]).toEqual([
      'kg',
      'lb',
      'cm',
      'in',
    ])
  })
  it('lee números con coma o punto y redondea a uno', () => {
    expect(leerNumero('77,5')).toBe(77.5)
    expect(leerNumero(' 80 ')).toBe(80)
    expect(leerNumero('')).toBeNull()
    expect(leerNumero('abc')).toBeNull()
    expect(uno(77.46)).toBe('77.5')
  })
  it('IMC y sus tramos, con los datos de Anderson y su esposa', () => {
    expect(imc(115, 176)).toBeCloseTo(37.1, 1)
    expect(tramoImc(imc(115, 176))).toBe('obesidad2')
    expect(tramoImc(imc(80, 160))).toBe('obesidad1')
    expect(['bajo', 'normal', 'sobrepeso', 'obesidad3'].map((t, n) => [t, tramoImc([17, 22, 27, 41][n])])).toEqual([
      ['bajo', 'bajo'],
      ['normal', 'normal'],
      ['sobrepeso', 'sobrepeso'],
      ['obesidad3', 'obesidad3'],
    ])
    expect(pesoSano(176)).toBeCloseTo(77.1, 1)
    expect(cinturaEstatura(110, 176)).toBeCloseTo(0.625)
  })
  it('primera y última de cada medida, y ritmo semanal', () => {
    const m = [
      { fecha: '2026-01-01', pesoKg: 115 },
      { fecha: '2026-01-15', cinturaCm: 118 },
      { fecha: '2026-01-29', pesoKg: 112, cinturaCm: 115 },
    ]
    expect(primeraYUltima(m, 'pesoKg')).toEqual({ primera: 115, ultima: 112, desde: '2026-01-01' })
    expect(primeraYUltima(m, 'brazoCm')).toBeNull()
    expect(ritmoSemanal(m, 60)).toBeCloseTo(-0.75)
    expect(ritmoSemanal(m.slice(0, 1))).toBeNull()
    expect(
      ritmoSemanal([
        { fecha: '2026-01-01', pesoKg: 1 },
        { fecha: '2026-01-03', pesoKg: 1 },
      ]),
    ).toBeNull()
  })
})

describe('meta y pasos', () => {
  it('la zancada crece al trotar y los pasos salen de las muestras', () => {
    expect(zancadaM(176, 5)).toBeCloseTo(0.73, 2)
    expect(zancadaM(176, 9)).toBeCloseTo(1.14, 2)
    const muestras = [
      { s: 0, v: 4.5, i: 0, p: null },
      { s: 60, v: 0, i: 0, p: null },
      { s: 120, v: 4.5, i: 0, p: null },
    ]
    /* 4,5 km/h = 1,25 m/s; 60 s = 75 m; dos minutos andando = 150 m / 0,73 m ≈ 205 pasos. */
    expect(pasosDe(muestras, 176, 180)).toBe(205)
    expect(pasosDe(muestras, 176)).toBe(103)
  })
  it('avance hacia cada tipo de meta', () => {
    const a = { segundos: 900, distanciaM: 1500, kcal: 120, pasos: 2500 }
    expect(hechoDe('min', a)).toBe(15)
    expect(hechoDe('km', a)).toBe(1.5)
    expect(hechoDe('kcal', a)).toBe(120)
    expect(parteDe({ tipo: 'min', valor: 30 }, a)).toBe(0.5)
    expect(parteDe({ tipo: 'pasos', valor: 2000 }, a)).toBe(1)
    expect(textoMeta({ tipo: 'pasos', valor: 10000 })).toMatch(/10.000 pasos/)
    expect(textoMeta({ tipo: 'km', valor: 3 })).toBe('3 km')
  })
})

describe('rutinas', () => {
  it('todas tienen calentamiento, enfriamiento y duran entre 8 y 45 minutos', () => {
    for (const r of RUTINAS) {
      const min = duracionRutina(r) / 60
      expect(min).toBeGreaterThan(8)
      expect(min).toBeLessThan(45)
      expect(r.pasos[0].tipo).toBe('calentar')
      expect(r.pasos[r.pasos.length - 1].tipo).toBe('enfriar')
      expect(r.pasos.slice(-2).some((p) => p.tipo === 'pausa' && p.seg === 0)).toBe(false)
    }
  })
  it('las de nivel 1 no tienen saltos', () => {
    const nivel1 = RUTINAS.filter((r) => r.nivel === 1).flatMap((r) => r.pasos.map((p) => p.nombre))
    expect(nivel1.join(' ')).not.toMatch(/burpee|salto/i)
  })
  it('calorías, paso actual y sugerida del día', () => {
    const r = rutina('R-TAB1')!
    expect(kcalRutina(r, 115)).toBeGreaterThan(kcalRutina(r, 80))
    expect(kcalRutina(r, 115, 0)).toBe(0)
    expect(pasoEn(r, 0)).toEqual({ n: 0, resta: 45 })
    expect(pasoEn(r, 50)?.n).toBe(1)
    expect(pasoEn(r, duracionRutina(r))).toBeNull()
    expect(sugerida('poco', 0).id).toBe('R-FUE1')
    expect(sugerida('regular', 0).id).toBe('R-FUE2')
    expect(sugerida('activo', 1).id).toBe('R-TAB2')
    expect(sugerida('nada', 2).id).toBe('R-MOV')
    expect(rutina('NO')).toBeUndefined()
  })
})

describe('errores y fotos', () => {
  it('saca nombre y texto de lo que sea que lance el navegador', () => {
    expect(textoDeError('raro')).toBe('raro')
    expect(textoDeError(new TypeError('x'))).toBe('TypeError: x')
    expect(textoDeError({ name: 'SecurityError' })).toBe('SecurityError')
    expect(textoDeError(42)).toBe('42')
    expect(textoDeError(null)).toBe('null')
  })
  it('achica las fotos sin agrandarlas', () => {
    expect(reducir(4032, 3024)).toEqual({ ancho: 1280, alto: 960 })
    expect(reducir(3024, 4032)).toEqual({ ancho: 960, alto: 1280 })
    expect(reducir(800, 600)).toEqual({ ancho: 800, alto: 600 })
  })
})
