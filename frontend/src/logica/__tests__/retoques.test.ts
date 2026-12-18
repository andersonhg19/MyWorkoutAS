import type { Entreno } from '@sesion'

import { PERSONA_MEDIA } from '../entrenos'
import { duracionPasos, empezarPlan, sesionRetocada } from '../miPlan'
import {
  MAX_CAMBIOS,
  ajusteRapido,
  aplicarCambios,
  claveSesion,
  conCambios,
  podar,
  rapidoDeHoy,
  suavizarCuesta,
  sumarCambio,
} from '../retoques'

const base: Entreno = {
  schema: 'treadmill-workout/1',
  id: 'x',
  name: 'Prueba',
  source: { name: 'p', license: 'p' },
  steps: [
    { type: 'steady', duration: 300, speed: 4, intent: 'calentar' },
    {
      type: 'repeat',
      times: 4,
      steps: [
        { type: 'steady', duration: 120, speed: 6, incline: 6, intent: 'caminar' },
        { type: 'steady', duration: 60, speed: 4.5, intent: 'recuperar' },
      ],
    },
    { type: 'ramp', duration: 180, from: { speed: 5 }, to: { speed: 3.5 }, intent: 'enfriar' },
  ],
}
const LIM = { velMin: 1, velMax: 8, inclMax: 10 }

it('cambia velocidad, inclinación y duración de un tramo dentro de una repetición', () => {
  const { entreno, descartados } = aplicarCambios(base, [{ p: '1.0', v: 5.5, i: 8, s: 150 }])
  expect(descartados).toBe(0)
  expect(entreno.steps[1]).toMatchObject({ steps: [{ speed: 5.5, incline: 8, duration: 150 }, {}] })
  /* El original no se toca. */
  expect(base.steps[1]).toMatchObject({ steps: [{ speed: 6, incline: 6, duration: 120 }, {}] })
})

it('vueltas, duplicar, mover y quitar; nunca deja la sesión vacía', () => {
  const { entreno } = aplicarCambios(base, [
    { p: '1', x: 6 },
    { p: '0', dup: 1 },
    { p: '3', mv: -1 },
    { p: '0', del: 1 },
  ])
  expect(entreno.steps).toHaveLength(3)
  expect(entreno.steps.map((s) => s.type)).toEqual(['steady', 'ramp', 'repeat'])
  expect(entreno.steps[2]).toMatchObject({ times: 6 })
  const uno: Entreno = { ...base, steps: [base.steps[0]] }
  expect(aplicarCambios(uno, [{ p: '0', del: 1 }]).descartados).toBe(1)
})

it('recorta a límites sanos y descarta rutas que ya no existen', () => {
  const { entreno, descartados } = aplicarCambios(base, [
    { p: '0', s: 5, v: 99, i: -3 },
    { p: '9', v: 5 },
    { p: '1.7', v: 5 },
    { p: 'a.b', v: 5 },
  ])
  expect(entreno.steps[0]).toMatchObject({ duration: 30, speed: 20, incline: 0 })
  expect(descartados).toBe(3)
})

it('en una rampa cambia hasta dónde llega', () => {
  const { entreno } = aplicarCambios(base, [{ p: '2', v: 4, i: 2 }])
  expect(entreno.steps[2]).toMatchObject({ from: { speed: 5 }, to: { speed: 4, incline: 2 } })
})

it('junta cambios seguidos al mismo tramo para no crecer sin fin', () => {
  let l = sumarCambio([], { p: '0', v: 4.1 })
  l = sumarCambio(l, { p: '0', v: 4.2 })
  l = sumarCambio(l, { p: '0', i: 1 })
  l = sumarCambio(l, { p: '1', x: 5 })
  l = sumarCambio(l, { p: '1', x: 6 })
  expect(l).toEqual([
    { p: '0', v: 4.2, i: 1 },
    { p: '1', x: 6 },
  ])
})

it('guarda por sesión con tope y «volver al original» borra la clave', () => {
  const r = conCambios(undefined, '1-2', [{ p: '0', v: 4 }])
  expect(r).toEqual({ e: { '1-2': [{ p: '0', v: 4 }] } })
  expect(conCambios(r!, '1-2', [])).toEqual({ e: {} })
  expect(
    conCambios(
      r!,
      '1-3',
      Array.from({ length: MAX_CAMBIOS + 1 }, () => ({ p: '0', v: 4 })),
    ),
  ).toBeNull()
})

it('el ajuste rápido solo vale hoy y se traduce a lo que el plan ya respeta', () => {
  const r = { hoy: { f: '2026-12-18', k: 'cansado' as const } }
  expect(rapidoDeHoy(r, '2026-12-18')?.k).toBe('cansado')
  expect(rapidoDeHoy(r, '2026-12-19')).toBeUndefined()
  expect(ajusteRapido({ ritmo: 1 }, { k: 'cansado' })).toMatchObject({ ritmo: 0.9, minutos: 0.8 })
  expect(ajusteRapido({}, { k: 'duro' })).toEqual({ ritmo: 1.05 })
  expect(ajusteRapido({ maxMinutos: 40 }, { k: 'corto', min: 20 })).toEqual({ maxMinutos: 20 })
  expect(ajusteRapido({ maxMinutos: 15 }, { k: 'corto', min: 20 })).toEqual({ maxMinutos: 15 })
  const suave = suavizarCuesta(base)
  expect(suave.steps[1]).toMatchObject({ steps: [{ incline: 4 }, { incline: 0 }] })
})

it('podar quita semanas pasadas y ajustes de otro día', () => {
  expect(
    podar({ e: { '1-1': [{ p: '0', v: 4 }], '3-1': [{ p: '0', v: 4 }] }, hoy: { f: 'ayer', k: 'duro' } }, 2, 'hoy'),
  ).toEqual({ e: { '3-1': [{ p: '0', v: 4 }] } })
  expect(podar({ e: { '1-1': [] } }, 2, 'hoy')).toBeUndefined()
  expect(podar(undefined, 1, 'hoy')).toBeUndefined()
})

it('la sesión del plan con mis cambios: el original se conserva y el esfuerzo no pasa el tope del nivel', () => {
  const m = empezarPlan('primeros-pasos', 'principiante', '2026-12-18')
  const original = sesionRetocada(m, 1, 1, PERSONA_MEDIA, LIM)
  expect(original.retoque).toBeUndefined()
  const con = sesionRetocada(
    { ...m, retoques: { e: { [claveSesion(1, 1)]: [{ p: '0', v: 12, i: 10 }] } } },
    1,
    1,
    PERSONA_MEDIA,
    LIM,
  )
  expect(con.retoque).toMatchObject({ cambios: 1, topados: 1 })
  const primero = con.steps[0]
  expect(primero.type === 'steady' && primero.speed < 12).toBe(true)
  /* Más largo o más corto: lo previsto se ajusta a lo editado. */
  const corta = sesionRetocada(
    { ...m, retoques: { e: { '1-1': [{ p: String(original.steps.length - 1), del: 1 }] } } },
    1,
    1,
    PERSONA_MEDIA,
    LIM,
  )
  expect(corta.minutosPrevistos).toBeLessThan(original.minutosPrevistos)
  expect(duracionPasos(corta.steps)).toBeLessThan(duracionPasos(original.steps))
})

it('cansado hoy: más suave y más corta, y solo para la sesión de la semana en curso', () => {
  const m = {
    ...empezarPlan('primeros-pasos', 'principiante', '2026-12-18'),
    retoques: { hoy: { f: '2026-12-18', k: 'cansado' as const } },
  }
  const normal = sesionRetocada(m, 1, 1, PERSONA_MEDIA, LIM)
  const hoy = sesionRetocada(m, 1, 1, PERSONA_MEDIA, LIM, {}, '2026-12-18')
  expect(hoy.retoque?.rapido).toBe('cansado')
  expect(duracionPasos(hoy.steps)).toBeLessThanOrEqual(duracionPasos(normal.steps))
  expect(sesionRetocada(m, 2, 1, PERSONA_MEDIA, LIM, {}, '2026-12-18').retoque).toBeUndefined()
})
