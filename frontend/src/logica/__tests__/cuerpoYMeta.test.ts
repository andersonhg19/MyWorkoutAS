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
import { hechoDe, parteDe, pasosDe, textoMeta } from '@logica/meta'
import { cadenciaDe, esActivo } from '@sesion/acsm'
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
  it('la cadencia sigue la tabla medida en cinta y los pasos salen de las muestras', () => {
    expect(cadenciaDe(4.8, 170.7)).toBeCloseTo(114, 0)
    expect(cadenciaDe(3.2, 170.7)).toBeCloseTo(96, 0)
    expect(cadenciaDe(10.4, 170)).toBeCloseTo(171.2, 0)
    expect(cadenciaDe(0, 170)).toBe(0)
    expect(cadenciaDe(9, 150)).toBeGreaterThan(cadenciaDe(9, 190))
    expect(cadenciaDe(0.4, 170.7)).toBeCloseTo(22.5, 0)
    expect(cadenciaDe(7.6, 170.7, false)).toBeGreaterThan(135)
    const muestras = [
      { s: 0, v: 4.5, i: 0, p: null },
      { s: 60, v: 0, i: 0, p: null },
      { s: 120, v: 4.5, i: 0, p: null },
    ]
    /* 4,5 km/h ≈ 111 pasos/min en la tabla; con 176 cm, ×√(170,7/176) ≈ 109 por minuto. */
    expect(pasosDe(muestras, 176, 180)).toBe(219)
    expect(pasosDe(muestras, 176)).toBe(109)
  })
  it('un minuto es activo desde 3 MET o 100 pasos por minuto', () => {
    expect(esActivo(2, 0)).toBe(false)
    expect(esActivo(4.3, 0)).toBe(true)
    expect(esActivo(3, 5)).toBe(true)
    expect(esActivo(3.7, 0, 165)).toBe(true)
    expect(esActivo(3.7, 0)).toBe(false)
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

describe('ayuno', () => {
  const y = require('../ayuno') as typeof import('../ayuno')
  const a = (inicio: string, fin: string | null, metaHoras = 16) => ({
    id: inicio,
    protocolo: '16:8' as const,
    metaHoras,
    inicio,
    fin,
  })
  it('fases orientativas y consejo de entreno', () => {
    expect(y.faseDe(1).nombre).toBe('Digiriendo')
    expect(y.faseDe(13).nombre).toBe('Usando más grasa')
    expect(y.faseDe(30).nombre).toBe('Ayuno largo')
    expect(y.consejoEntreno(10)).toBeNull()
    expect(y.consejoEntreno(17)).toMatch(/después de tu primera comida/)
    expect(y.consejoEntreno(21)).toMatch(/suave/)
    expect(y.consejoEntreno(25)).toMatch(/24 h/)
  })
  it('horas, cumplido y texto', () => {
    expect(y.horasEntre('2026-12-14T20:00:00Z', '2026-12-15T12:30:00Z')).toBe(16.5)
    expect(y.cumplido(a('2026-12-14T20:00:00Z', '2026-12-15T12:00:00Z'))).toBe(true)
    expect(y.cumplido(a('2026-12-14T20:00:00Z', '2026-12-15T11:00:00Z'))).toBe(false)
    expect(y.cumplido(a('2026-12-14T20:00:00Z', null))).toBe(false)
    expect(y.aHorasMin(16.5)).toBe('16 h 30 min')
    expect(y.protocoloDe('16:8')?.horas).toBe(16)
    expect(y.protocoloDe('libre')).toBeUndefined()
    expect(y.horasEntre(new Date(Date.now() - 3_600_000).toISOString())).toBeCloseTo(1, 1)
  })
  it('semana: cuenta por día de fin y solo los de esta semana', () => {
    const hoy = new Date('2026-12-16T15:00:00')
    const s = y.semanaDeAyunos(
      [
        a('2026-12-14T20:00:00', '2026-12-15T12:00:00'),
        a('2026-12-15T21:00:00', '2026-12-16T10:00:00'),
        a('2026-12-06T20:00:00', '2026-12-07T13:00:00'),
        a('2026-12-16T20:00:00', null),
      ],
      hoy,
    )
    expect(s.horas[1]).toBe(16)
    expect(s.horas[2]).toBe(13)
    expect(s.horas[0]).toBe(0)
    expect(s.cumplidos).toBe(1)
  })
})
