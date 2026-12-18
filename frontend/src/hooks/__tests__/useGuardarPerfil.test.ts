import type { Perfil } from '@servicios/casa'

import { aplicarCambio } from '../useGuardarPerfil'

const base = { nombre: 'Ana', diasSemana: 3, entreno: { nivel: 'poco', metas: { pasos: 8000 } } } as unknown as Perfil

it('solo toca lo que cambia: lo que guardó otro dispositivo se queda', () => {
  /* El otro dispositivo ya guardó un programa de fuerza; este solo cambia las metas. */
  const delServidor = { ...base, entreno: { ...base.entreno, fuerza: { id: 'primeros-pasos' } } } as unknown as Perfil
  const r = aplicarCambio(delServidor, { entreno: { metas: { pasos: 10000 } }, campos: { diasSemana: 4 } })
  expect(r.entreno).toEqual({ nivel: 'poco', metas: { pasos: 10000 }, fuerza: { id: 'primeros-pasos' } })
  expect(r.diasSemana).toBe(4)
  expect(r.nombre).toBe('Ana')
})

it('undefined quita la clave y no cambia el original', () => {
  const con = { ...base, entreno: { ...base.entreno, fuerza: { id: 'x' } } } as unknown as Perfil
  const r = aplicarCambio(con, { entreno: { fuerza: undefined } })
  expect(r.entreno).not.toHaveProperty('fuerza')
  expect(con.entreno).toHaveProperty('fuerza')
})
