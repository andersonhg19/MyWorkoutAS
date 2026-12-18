import type { Ayuno, Comida } from '@servicios/casa'

import {
  aReloj,
  cierreVentana,
  comidaDuranteAyuno,
  comidasDelDia,
  estadoAyuno,
  proximaHora,
  sugerirOlvidado,
  ultimaComida,
  ventanaPromedio,
} from '../ayuno'

/** Horas locales de un día fijo, para que la prueba no dependa de la zona del equipo. */
const a = (dia: number, h: number, m = 0) => new Date(2026, 11, dia, h, m).getTime()
const iso = (ms: number) => new Date(ms).toISOString()
const ayuno = (inicio: number, fin: number | null, meta = 16): Ayuno => ({
  id: `a${inicio}`,
  protocolo: '16:8',
  metaHoras: meta,
  inicio: iso(inicio),
  fin: fin === null ? null : iso(fin),
})
const comida = (ms: number, tipo: Comida['tipo'] = 'comida'): Comida => ({ id: `c${ms}`, momento: iso(ms), tipo })

it('ayunando: cuenta desde el inicio', () => {
  const e = estadoAyuno({ activo: ayuno(a(17, 20), null), historial: [] }, a(18, 8))
  expect(e).toMatchObject({ tipo: 'ayunando', meta: 16, horas: 12 })
})

it('al terminar se abre la ventana: 24 h menos la meta, o hasta la hora del horario', () => {
  const historial = [ayuno(a(17, 20), a(18, 12))]
  expect(estadoAyuno({ activo: null, historial }, a(18, 14))).toMatchObject({
    tipo: 'ventana',
    cierra: a(18, 20),
    faltaMs: 6 * 3_600_000,
    horas: 8,
  })
  const horario = { protocolo: '14:10' as const, metaHoras: 14, inicioLocal: '21:30' }
  expect(estadoAyuno({ activo: null, historial, horario }, a(18, 14))).toMatchObject({ cierra: a(18, 21, 30) })
  expect(estadoAyuno({ activo: null, historial }, a(18, 21))).toEqual({ tipo: 'cerrada', cerro: a(18, 20) })
  expect(estadoAyuno({ activo: null, historial }, a(19, 13))).toEqual({ tipo: 'libre' })
  expect(estadoAyuno({ activo: null, historial: [] }, a(18, 13))).toEqual({ tipo: 'libre' })
})

it('la próxima hora del horario cruza la medianoche', () => {
  expect(proximaHora('06:00', a(18, 23))).toBe(a(19, 6))
  expect(proximaHora('20:00', a(18, 20))).toBe(a(19, 20))
  expect(cierreVentana(a(18, 12), 16)).toBe(a(18, 20))
})

it('comidas del día, la última reciente y la que cae dentro de un ayuno', () => {
  const comidas = [
    comida(a(18, 13)),
    comida(a(18, 8), 'sin_calorias'),
    comida(a(17, 21)),
    comida(a(18, 19, 30), 'snack'),
  ]
  expect(comidasDelDia(comidas, new Date(a(18, 12))).map((c) => c.momento)).toEqual([
    iso(a(18, 8)),
    iso(a(18, 13)),
    iso(a(18, 19, 30)),
  ])
  expect(ultimaComida(comidas, a(18, 21))?.momento).toBe(iso(a(18, 19, 30)))
  expect(ultimaComida(comidas, a(19, 6))).toBeUndefined()
  /* El café sin azúcar no rompe el ayuno: no se ofrece terminarlo. */
  expect(comidaDuranteAyuno(comidas, ayuno(a(17, 22), null))?.momento).toBe(iso(a(18, 13)))
  expect(comidaDuranteAyuno([comida(a(18, 8), 'sin_calorias')], ayuno(a(17, 22), null))).toBeUndefined()
  expect(comidaDuranteAyuno(comidas, null)).toBeUndefined()
})

it('un ayuno olvidado se sugiere desde la última comida de ayer hasta la primera de hoy', () => {
  const comidas = [comida(a(17, 13)), comida(a(17, 20, 15)), comida(a(18, 11, 45)), comida(a(18, 7), 'sin_calorias')]
  expect(sugerirOlvidado(comidas, new Date(a(18, 0)), 16)).toEqual({
    inicio: a(17, 20, 15),
    fin: a(18, 11, 45),
    desdeMarcas: true,
  })
  expect(sugerirOlvidado([], new Date(a(18, 0)), 16)).toEqual({ inicio: a(17, 20), fin: a(18, 12), desdeMarcas: false })
})

it('ventana promedio de la semana con días de al menos dos comidas', () => {
  const comidas = [comida(a(17, 12)), comida(a(17, 20)), comida(a(18, 13)), comida(a(18, 19)), comida(a(16, 9))]
  expect(ventanaPromedio(comidas, new Date(a(18, 22)))).toEqual({ primera: 12 * 60 + 30, ultima: 19 * 60 + 30 })
  expect(ventanaPromedio([comida(a(18, 9))], new Date(a(18, 22)))).toBeNull()
  expect(aReloj(12 * 60 + 5)).toBe('12:05')
})
