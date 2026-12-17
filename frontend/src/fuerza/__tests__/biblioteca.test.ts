import fs from 'fs'
import path from 'path'

import { BIBLIOTECA, ejercicioDe, escaleraDe, implementosIniciales, puedeHacerse, soloCuerpo } from '../biblioteca'
import { FOTOS_EJERCICIO, fotosDe } from '../imagenes'
import { MET, esDeGimnasio } from '../tipos'

const CARPETA = path.join(__dirname, '../../../assets/ejercicios')

describe('biblioteca de ejercicios', () => {
  it('ids únicos y un catálogo amplio', () => {
    expect(new Set(BIBLIOTECA.map((e) => e.id)).size).toBe(BIBLIOTECA.length)
    expect(BIBLIOTECA.length).toBeGreaterThanOrEqual(90)
    expect(BIBLIOTECA.length).toBeLessThanOrEqual(140)
  })

  it('cubre cada región con casa y gimnasio', () => {
    const por = (r: string) => BIBLIOTECA.filter((e) => e.region === r)
    expect(por('pierna_gluteo').length).toBeGreaterThanOrEqual(30)
    for (const r of ['pecho', 'espalda', 'hombro', 'brazos', 'core']) expect(por(r).length).toBeGreaterThanOrEqual(5)
    for (const lugar of ['casa', 'gimnasio'] as const) {
      expect(
        BIBLIOTECA.filter((e) => e.region === 'pierna_gluteo' && e.lugares.includes(lugar)).length,
      ).toBeGreaterThan(15)
    }
  })

  it('cada ficha trae técnica completa', () => {
    for (const e of BIBLIOTECA) {
      const t = e.tecnica
      expect(e.nombre.length).toBeGreaterThan(3)
      expect(t.preparacion.length).toBeGreaterThan(15)
      expect(t.pasos.length).toBeGreaterThanOrEqual(3)
      expect(t.pasos.length).toBeLessThanOrEqual(6)
      for (const p of t.pasos) expect(p.length).toBeGreaterThan(8)
      expect(t.errores.length).toBeGreaterThanOrEqual(2)
      expect(t.errores.length).toBeLessThanOrEqual(4)
      expect(t.seguridad.length).toBeGreaterThan(10)
      expect(t.respiracion.length).toBeGreaterThan(10)
      expect(e.musculos.principales.length).toBeGreaterThan(0)
      expect(e.implementos.length).toBeGreaterThan(0)
    }
  })

  it('MET del Compendio y lugares coherentes con los implementos', () => {
    const validos = Object.values(MET)
    for (const e of BIBLIOTECA) {
      expect(validos.some((m) => m.met === e.met && m.codigo === e.codigoMet)).toBe(true)
      const enCasa = e.implementos.some((alt) => alt.every((i) => !esDeGimnasio(i)))
      expect(e.lugares.includes('casa')).toBe(enCasa)
      expect(e.lugares).toContain('gimnasio')
    }
  })

  it('regresión y progresión apuntan a ids existentes y en orden de dificultad', () => {
    for (const e of BIBLIOTECA) {
      for (const otro of [e.regresion, e.progresion]) {
        if (otro === null) continue
        expect(ejercicioDe(otro)).toBeDefined()
        expect(otro).not.toBe(e.id)
      }
      if (e.regresion) expect(ejercicioDe(e.regresion)!.nivel).toBeLessThanOrEqual(e.nivel)
      if (e.progresion) expect(ejercicioDe(e.progresion)!.nivel).toBeGreaterThanOrEqual(e.nivel)
      expect(escaleraDe(e.id).map((x) => x.id)).toContain(e.id)
    }
    expect(escaleraDe('no-existe')).toEqual([])
  })

  it('escaleras de calistenia: de la flexión en la pared a la arquero y del crunch a la vela', () => {
    const flex = escaleraDe('flexion').map((e) => e.id)
    expect(flex[0]).toBe('flexion-pared')
    expect(flex).toContain('flexion-arquero')
    const velita = escaleraDe('velita').map((e) => e.id)
    expect(velita[0]).toBe('crunch')
    expect(velita[velita.length - 1]).toBe('vela-sostenida')
    expect(escaleraDe('dominada').map((e) => e.id)).toContain('dominada-negativa')
  })

  it('implementos: alternativas, solo cuerpo e iniciales por lugar', () => {
    const goblet = ejercicioDe('sentadilla-goblet')!
    expect(puedeHacerse(goblet, ['kettlebell'])).toBe(true)
    expect(puedeHacerse(goblet, ['banda'])).toBe(false)
    expect(soloCuerpo(ejercicioDe('flexion')!)).toBe(true)
    expect(soloCuerpo(goblet)).toBe(false)
    expect(implementosIniciales('casa')).toEqual(['silla', 'colchoneta'])
    expect(implementosIniciales('gimnasio')).toContain('prensa')
  })

  it('el puente no carga la rodilla y hay opciones amables en cada patrón de pierna', () => {
    expect(ejercicioDe('puente-gluteo')!.rodilla).toBe('baja')
    for (const patron of ['sentadilla', 'bisagra', 'puente', 'abduccion', 'cuadriceps'] as const) {
      expect(BIBLIOTECA.some((e) => e.patron === patron && e.rodilla !== 'alta' && soloCuerpo(e))).toBe(true)
    }
  })
})

describe('imágenes', () => {
  it('cada ejercicio con imagen tiene sus dos fotos WebP en disco y en el mapa', () => {
    let total = 0
    for (const e of BIBLIOTECA) {
      const fotos = fotosDe(e.id)
      if (!e.imagen) {
        expect(fotos).toBeNull()
        continue
      }
      expect(fotos).not.toBeNull()
      expect(e.imagen.fuente).toBe('free-exercise-db')
      if (e.imagen.fidelidad === 'parecida') expect(e.imagen.nota?.length).toBeGreaterThan(10)
      for (const n of [0, 1]) {
        const archivo = path.join(CARPETA, `${e.id}-${n}.webp`)
        expect(fs.existsSync(archivo)).toBe(true)
        const b = fs.readFileSync(archivo)
        expect(b.subarray(0, 4).toString()).toBe('RIFF')
        expect(b.subarray(8, 12).toString()).toBe('WEBP')
        expect(b.length).toBeLessThan(80_000)
        total += b.length
      }
    }
    expect(total).toBeLessThan(8 * 1024 * 1024)
  })

  it('el mapa no trae fotos de ejercicios que no existen o no las declaran', () => {
    for (const id of Object.keys(FOTOS_EJERCICIO)) expect(ejercicioDe(id)?.imagen).toBeTruthy()
    const archivos = fs.readdirSync(CARPETA).filter((f) => f.endsWith('.webp'))
    expect(archivos.length).toBe(Object.keys(FOTOS_EJERCICIO).length * 2)
    expect(fs.existsSync(path.join(CARPETA, 'CREDITOS.md'))).toBe(true)
  })
})
