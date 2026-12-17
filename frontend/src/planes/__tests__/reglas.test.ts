import { vo2 } from '@sesion/acsm'

import {
  CRIBADO,
  PerfilDeEntreno,
  RespuestasCribado,
  SemanaHecha,
  evaluarCribado,
  fcMaxima,
  imc,
  ritmosIniciales,
  semanaTrasAusencia,
  siguienteAjuste,
  zonasDePulso,
} from '..'
import { adaptar, costoPorKmh, normalizarLimites } from '../costo'

const perfil = (cambios: Partial<PerfilDeEntreno> = {}): PerfilDeEntreno => ({
  edad: 38,
  sexo: 'X',
  pesoKg: 70,
  alturaCm: 170,
  diasPorSemana: 4,
  minutosPorSesion: 45,
  correPermitido: true,
  betabloqueante: false,
  embarazo: false,
  ...cambios,
})

const respuestas = (cambios: RespuestasCribado = {}): RespuestasCribado => ({
  ...Object.fromEntries(CRIBADO.map((p) => [p.id, p.id === 'activo'])),
  ...cambios,
})
const verde = evaluarCribado(respuestas())

describe('fisiología', () => {
  it('calcula IMC y FC máxima', () => {
    expect(imc(80, 200)).toBe(20)
    expect([30, 40, 50, 60].map((e) => fcMaxima(e))).toEqual([187, 180, 173, 166])
    expect([30, 40].map((e) => fcMaxima(e, 'F'))).toEqual([180, 171])
  })

  it('da las zonas del ejemplo: 38 años, reposo 66', () => {
    const z = zonasDePulso(perfil(), 66)!
    expect(z.map((x) => x.desde)).toEqual([66, 112, 135, 153, 170])
    expect(z.map((x) => x.hasta)).toEqual([111, 134, 152, 169, null])
  })

  it('sin reposo creíble usa % de la máxima; con betabloqueante o embarazo no da zonas', () => {
    expect(zonasDePulso(perfil({ edad: 40 }))!.map((x) => x.desde)).toEqual([103, 116, 139, 155, 173])
    expect(zonasDePulso(perfil(), 20)).toEqual(zonasDePulso(perfil()))
    expect(zonasDePulso(perfil({ betabloqueante: true }), 60)).toBeNull()
    expect(zonasDePulso(perfil({ embarazo: true }), 60)).toBeNull()
  })

  it('estima ritmos de partida por nivel y respeta los medidos', () => {
    const p = ritmosIniciales(perfil())
    expect(p.caminar).toBeGreaterThan(4.5)
    expect(p.caminar).toBeLessThan(5)
    expect(ritmosIniciales(perfil(), 'avanzado').caminar).toBeGreaterThan(p.caminar)
    expect(ritmosIniciales(perfil({ edad: 70 }))).toMatchObject({ trotar: null })
    expect(ritmosIniciales(perfil({ edad: 70, ritmoCaminar: 8 })).caminar).toBeLessThanOrEqual(6.5)
    expect(ritmosIniciales(perfil({ correPermitido: false, ritmo5k: 10 }))).toMatchObject({
      trotar: null,
      cincoK: null,
    })
    expect(ritmosIniciales(perfil({ ritmo5k: 11.5 })).trotar).toBeCloseTo(10)
    const medido = ritmosIniciales(perfil({ ritmoCaminar: 5, ritmoTrotar: 8 }))
    expect(medido.cincoK).toBeCloseTo(9.2)
    expect(medido.estimados).toEqual(['cincoK'])
  })
})

describe('equivalencia por costo de oxígeno', () => {
  const lim = (velMax: number, inclMax: number) => ({ velMin: 1, velMax, inclMax })

  it('usa las ecuaciones de la app', () => {
    expect(costoPorKmh(false, 6) * 4).toBeCloseTo(vo2(4, 6) - 3.5)
    expect(costoPorKmh(true, 2) * 10).toBeCloseTo(vo2(10, 2) - 3.5)
  })

  it('reproduce los tres casos calculados', () => {
    const a = adaptar({ kmh: 12, incl: 1, corre: true, zona: 4 }, lim(10, 15))
    expect(a).toMatchObject({ kmh: 10, incl: 5, limitado: false })
    const b = adaptar({ kmh: 4.8, incl: 12, corre: false, zona: 3, velTope: 6.5 }, lim(12, 6))
    expect(b).toMatchObject({ kmh: 6.5, incl: 6, limitado: true })
    const c = adaptar({ kmh: 14, incl: 1, corre: true, zona: 4 }, lim(10, 3))
    expect(c.alcance).toBeCloseTo(0.78, 2)
    expect(c.limitado).toBe(true)
  })

  it('no sube la cuesta más de 4 puntos ni compensa al recuperar', () => {
    expect(adaptar({ kmh: 14, incl: 1, corre: true, zona: 4 }, lim(8, 15)).incl).toBe(5)
    expect(adaptar({ kmh: 3, incl: 5, corre: false, zona: 1 }, lim(8, 0))).toMatchObject({
      kmh: 3,
      incl: 0,
      alargar: 1,
    })
    expect(adaptar({ kmh: 12, incl: 1, corre: true, zona: 4, inclFija: true }, lim(10, 15)).incl).toBe(1)
  })

  it('normaliza los límites a los pasos de la cinta', () => {
    expect(normalizarLimites({ velMin: 0.85, velMax: 10.29, inclMax: 8.7 })).toEqual({
      velMin: 0.9,
      velMax: 10.2,
      inclMax: 8,
    })
  })
})

describe('cribado', () => {
  it('verde, ámbar, ámbar con visto bueno, rojo y fiebre', () => {
    expect(verde).toEqual({ resultado: 'ok', motivos: [], restricciones: [] })
    expect(evaluarCribado(respuestas({ lesion: true })).resultado).toBe('consulta')
    expect(evaluarCribado(respuestas({ lesion: true, vistoBueno: true })).resultado).toBe('solo_suave')
    expect(evaluarCribado(respuestas({ pecho: true, vistoBueno: true })).resultado).toBe('consulta')
    const fiebre = evaluarCribado(respuestas({ fiebre: true }))
    expect(fiebre.resultado).toBe('consulta')
    expect(fiebre.motivos[0]).toContain('descansa')
  })

  it('incompleto no deja entrenar', () => {
    expect(evaluarCribado({ pecho: false }).resultado).toBe('consulta')
  })

  it('guarda las restricciones', () => {
    const r = evaluarCribado(respuestas({ medicina_pulso: true, alimentacion: true, activo: false, vistoBueno: true }))
    expect(r.restricciones).toEqual(['sin_peso', 'sin_pulso', 'sin_fuerte'])
  })
})

describe('seguimiento', () => {
  const semana = (cambios: Partial<SemanaHecha> = {}): SemanaHecha => ({
    planId: 'cuesta-amable',
    semana: 2,
    minutosPrevistos: 100,
    minutosHechos: 100,
    diferenciaEsfuerzo: 0,
    dolor: 0,
    ...cambios,
  })

  it.each([
    [{ minutosHechos: 80 }, 'subir', 3, 1],
    [{ minutosHechos: 79 }, 'repetir', 2, 1],
    [{ diferenciaEsfuerzo: 2 }, 'repetir', 2, 1],
    [{ minutosHechos: 49 }, 'bajar', 1, 0.95],
    [{ dolor: 4 }, 'bajar', 1, 0.95],
    [{ diferenciaEsfuerzo: 3 }, 'bajar', 1, 0.95],
    [{ sintomas: true }, 'revisar_salud', 2, 1],
    [{ minutosPrevistos: 0 }, 'bajar', 1, 0.95],
    [{ semana: 12 }, 'terminado', 12, 1],
    [{ planId: 'salud-oms', semana: 4 }, 'subir', 5, 1],
  ] as const)('%j → %s', (cambios, accion, siguiente, ritmo) => {
    expect(siguienteAjuste([semana(cambios)])).toMatchObject({ accion, semana: siguiente, ritmo })
  })

  it('empieza en la semana 1 y baja el ritmo a la segunda repetición', () => {
    expect(siguienteAjuste([])).toMatchObject({ semana: 1, ritmo: 1 })
    const r = semana({ minutosHechos: 60 })
    expect(siguienteAjuste([r, r])).toMatchObject({ ritmo: 0.95, ofrecerPlanMasSuave: false })
    expect(siguienteAjuste([r, r, { ...r, ritmo: 0.95 }])).toMatchObject({ ritmo: 0.95, ofrecerPlanMasSuave: true })
  })

  it('dos semanas fáciles: caminando sube primero la cuesta y luego el ritmo; nunca con una descarga cerca', () => {
    const facil = (n: number, inclExtra = 0) => semana({ semana: n, diferenciaEsfuerzo: -2, inclExtra })
    expect(siguienteAjuste([facil(1), facil(2)])).toMatchObject({ ritmo: 1, inclExtra: 1 })
    expect(siguienteAjuste([facil(1, 3), facil(2, 3)])).toMatchObject({ ritmo: 1.02, inclExtra: 3 })
    expect(siguienteAjuste([facil(2), facil(3)]).inclExtra).toBe(0)
    expect(siguienteAjuste([facil(4), facil(5)]).inclExtra).toBe(0)
    const corriendo = (n: number) => ({ ...facil(n), planId: '10k' as const })
    expect(siguienteAjuste([corriendo(1), corriendo(2)])).toMatchObject({ ritmo: 1.02, inclExtra: 0 })
  })

  it('al bajar quita primero la cuesta extra', () => {
    expect(siguienteAjuste([semana({ dolor: 5, inclExtra: 2 })])).toMatchObject({ ritmo: 1, inclExtra: 1 })
  })

  it('limita la sesión larga con lo hecho en el último mes', () => {
    expect(siguienteAjuste([semana({ sesionLargaMin: 30 })]).maxMinutos).toBe(36)
    expect(siguienteAjuste([semana({ planId: '5k-mejor', carreraLargaKm: 5 })]).maxKmCarrera).toBe(5.5)
  })

  it('vuelve tras una ausencia', () => {
    const a = { planId: 'quemar-grasa' as const, nivel: 'intermedio' as const, semana: 7, ultimaCompletada: 6 }
    expect(semanaTrasAusencia({ ...a, dias: 6 })).toMatchObject({ semana: 7, primeraSesion: {} })
    expect(semanaTrasAusencia({ ...a, dias: 7 })).toMatchObject({
      semana: 6,
      primeraSesion: { ritmo: 0.95, topeZona: 3 },
    })
    expect(semanaTrasAusencia({ ...a, dias: 14 })).toMatchObject({
      semana: 5,
      primeraSesion: { ritmo: 0.9, minutos: 0.9, topeZona: 3 },
      restoDeSemana: { topeZona: 3 },
    })
    expect(semanaTrasAusencia({ ...a, dias: 28 })).toMatchObject({
      planId: 'quemar-grasa',
      semana: 1,
      recalibrar: true,
    })
    expect(semanaTrasAusencia({ ...a, semana: 10, dias: 55 }).semana).toBe(5)
    expect(semanaTrasAusencia({ ...a, dias: 56 })).toMatchObject({
      planId: 'quemar-grasa',
      nivel: 'principiante',
      semana: 1,
      cribadoNuevo: true,
    })
    const vo2 = { ...a, planId: '4x4-vo2' as const }
    expect(semanaTrasAusencia({ ...vo2, dias: 60 }).nivel).toBe('intermedio')
  })

  it('tras enfermedad, la primera sesión es muy suave', () => {
    const r = semanaTrasAusencia({
      planId: 'primeros-pasos',
      nivel: 'principiante',
      semana: 1,
      ultimaCompletada: 0,
      dias: 8,
      porEnfermedad: true,
    })
    expect(r).toMatchObject({ semana: 1, primeraSesion: { topeZona: 1, maxMinutos: 20 } })
    expect(r.mensaje).toContain('sin fiebre')
  })
})
