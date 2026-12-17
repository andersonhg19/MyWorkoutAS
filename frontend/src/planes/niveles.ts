/* Niveles de carga: ritmos de referencia por nivel y sexo, y un tope de MET por nivel con las ecuaciones ACSM.
   Las tablas de los planes van en % de estos ritmos; el tope impide combinaciones absurdas
   (por ejemplo, 9 km/h con 10 % para alguien que empieza: unos 13 MET).
   Todas las cifras son puntos de partida: mandan el esfuerzo percibido, el habla y los síntomas. */
import { vo2 } from '@sesion/acsm'

import type { NivelPlan, PerfilDeEntreno, Sexo, TipoPlan } from './tipos'

export interface Referencias {
  /** Caminar vivo: hablas, pero no cantas. km/h. */
  C: number
  /** Trote suave: ritmo E («easy») de Daniels. km/h. */
  T: number
  /** Ritmo de 5 km. km/h. */
  V: number
}

/*
 * C (caminar vivo)
 *  - Principiante, hombre 4,8 km/h: «caminar rápido» ≈ 3 mph (NHS «Walking for health»; Mayo/NHLBI 3–4 mph).
 *    Coincide con la velocidad habitual de adultos de 20–59 años, 4,9–5,1 km/h en hombres (Bohannon y Andrews 2011).
 *  - Mujeres, 0,3 km/h menos: en ese metaanálisis las mujeres caminan 0,05–0,1 m/s (0,2–0,4 km/h) más despacio.
 *  - Intermedio 5,5 (hombre): punto medio del «rápido» de Mayo/NHLBI (4,8–6,4 km/h).
 *  - Avanzado 6,2 (hombre): ~85 % de la transición caminar-correr (~7,2 km/h, Rotstein 2005), donde caminar aún es cómodo.
 * T (trote suave) y V (5 km)
 *  - Principiante: tiempos medios de 5 km de participantes en EE. UU. (RunRepeat 2018): mujeres 41:21 (7,3 km/h),
 *    hombres 35:22 (8,5 km/h). El trote del principiante empieza en ~6,5 (mujer) y ~7 km/h (hombre), cerca de la
 *    transición caminar-correr; más lento, trotar cuesta casi lo mismo que caminar rápido.
 *  - Intermedio: 5 km en 27–35 min. Hombre 30:00 (10 km/h), mujer 33:20 (9 km/h). T = zona E de Daniels para esas
 *    marcas (≈ 70 % del VO2máx; tablas VDOT de Daniels y Gilbert).
 *  - Avanzado: 5 km en menos de 25 min. Hombre 24:00 (12,5), mujer 26:47 (11,2): la diferencia de ~10 % entre sexos
 *    en marcas de fondo. T, otra vez zona E de Daniels.
 * X (sin especificar) = promedio de mujer y hombre.
 */
const REFERENCIAS: Record<NivelPlan, Record<'M' | 'F', Referencias>> = {
  principiante: { F: { C: 4.5, T: 6.5, V: 7.3 }, M: { C: 4.8, T: 7.0, V: 8.5 } },
  intermedio: { F: { C: 5.2, T: 7.3, V: 9.0 }, M: { C: 5.5, T: 7.8, V: 10.0 } },
  avanzado: { F: { C: 5.8, T: 8.6, V: 11.2 }, M: { C: 6.2, T: 9.4, V: 12.5 } },
}

/*
 * Estatura de referencia para el ajuste de caminar. Media adulta mundial de la cohorte nacida en 1996, ~171 cm en
 * hombres y ~159 cm en mujeres (Our World in Data, con datos de NCD-RisC 2016, eLife 5:e13410). Por semejanza dinámica (número de Froude), la velocidad de caminar escala
 * con la raíz de la longitud de pierna. El ajuste se acota a ±5 % para que sea moderado: entre 160 y 175 cm la
 * diferencia esperada a igual esfuerzo es de solo un 4–5 %.
 */
const ESTATURA_REF: Record<'M' | 'F', number> = { M: 171, F: 159 }
const AJUSTE_ESTATURA_MAX = 0.05

/* Transición caminar-correr: 7,23 km/h en no corredores y 7,42 en corredores (Rotstein et al. 2005, MSSE,
   PMID 16286854); ~2,06 m/s en Hreljac 1993. Anclada a 170 cm y escalada
   por Froude. Por encima del 90 % caminar se vuelve incómodo e ineficiente: ese es el tope para caminar. */
const TRANSICION_KMH = 7.2
const ESTATURA_TRANSICION = 170
const FRACCION_CAMINAR = 0.9

/* Desde los 60 años la velocidad habitual baja: mujeres de 60–69, 1,24 m/s (4,5 km/h) frente a 4,7–5,0 entre los
   20 y los 59 (Bohannon y Andrews 2011). ≈ 8 % menos. Solo se aplica si la persona no midió su ritmo. */
const EDAD_MAYOR = 60
const FACTOR_MAYOR = 0.92

/* El trote cómodo va siempre por debajo del ritmo de 5 km: zona E de Daniels ≈ 80–87 % del ritmo de 5 km. */
const CINCO_K_POR_TROTE = 1.15
const TROTE_BAJO_5K = 1.05

const promedio = (f: Referencias, m: Referencias): Referencias => ({
  C: (f.C + m.C) / 2,
  T: (f.T + m.T) / 2,
  V: (f.V + m.V) / 2,
})

export const referenciasDe = (nivel: NivelPlan, sexo: Sexo): Referencias => {
  const r = REFERENCIAS[nivel]
  return sexo === 'X' ? promedio(r.F, r.M) : r[sexo]
}

const estaturaRef = (sexo: Sexo): number => (sexo === 'X' ? (ESTATURA_REF.F + ESTATURA_REF.M) / 2 : ESTATURA_REF[sexo])

/** Factor de caminar por estatura, entre 0,95 y 1,05. Sin estatura válida, 1. */
export const factorEstatura = (alturaCm: number, sexo: Sexo): number => {
  if (!Number.isFinite(alturaCm) || alturaCm < 120 || alturaCm > 230) return 1
  const f = Math.sqrt(alturaCm / estaturaRef(sexo))
  return Math.min(1 + AJUSTE_ESTATURA_MAX, Math.max(1 - AJUSTE_ESTATURA_MAX, f))
}

/** Lo más rápido que se pide caminando: 90 % de la transición caminar-correr según la estatura. */
export const caminarMaximo = (alturaCm: number): number => {
  const h = Number.isFinite(alturaCm) && alturaCm >= 120 && alturaCm <= 230 ? alturaCm : ESTATURA_TRANSICION
  return Number((FRACCION_CAMINAR * TRANSICION_KMH * Math.sqrt(h / ESTATURA_TRANSICION)).toFixed(1))
}

const valido = (x: number | undefined): x is number => x !== undefined && Number.isFinite(x) && x > 0

export interface RitmosDeNivel extends Referencias {
  /** Los que salen de la referencia y conviene medir. */
  estimados: ('caminar' | 'trotar' | 'cincoK')[]
}

/** Ritmos de la persona para un nivel: lo medido manda; si falta, la referencia de su nivel, sexo y estatura. */
export const ritmosDe = (p: PerfilDeEntreno, nivel: NivelPlan): RitmosDeNivel => {
  const ref = referenciasDe(nivel, p.sexo)
  const estimados: RitmosDeNivel['estimados'] = []
  let C = p.ritmoCaminar
  if (!valido(C)) {
    estimados.push('caminar')
    C = ref.C * factorEstatura(p.alturaCm, p.sexo) * (p.edad >= EDAD_MAYOR ? FACTOR_MAYOR : 1)
  }
  C = Math.min(C, caminarMaximo(p.alturaCm))
  let T = p.ritmoTrotar
  let V = p.ritmo5k
  if (!valido(T)) {
    estimados.push('trotar')
    T = valido(V) ? V / CINCO_K_POR_TROTE : ref.T
  }
  if (!valido(V)) {
    estimados.push('cincoK')
    V = valido(p.ritmoTrotar) ? T * CINCO_K_POR_TROTE : ref.V
  }
  return { C, T: Math.min(T, V / TROTE_BAJO_5K), V, estimados }
}

/** MET con las ecuaciones metabólicas ACSM (caminar o correr, con pendiente). */
export const metDe = (kmh: number, inclPct: number, corre: boolean): number => vo2(kmh, inclPct, corre) / 3.5

/*
 * Tope de MET por nivel.
 * Caminar (planes de caminar), hombre:
 *  - Principiante 6,0: límite superior de la intensidad moderada (3,0–5,9 MET en la tabla clásica de Garber 2011,
 *    ACSM; el texto completo es de pago: verificamos por fuentes secundarias el %FCR y la RPE, no los MET). El ACSM pide que
 *    quien empieza o tiene obesidad arranque en moderado (Donnelly 2009; Riebe 2015).
 *  - Intermedio 8,5: deja hacer el 12-3-30 original (4,8 km/h con 12 % ≈ 8,3 MET) y queda cerca del techo de la
 *    intensidad vigorosa de un adulto joven (6,0–8,7 MET, tabla clásica de Garber 2011; sin verificar en el texto).
 *  - Avanzado 11: deja el 4×4 en cuesta al 85–95 % de la FC máxima (Schjerve 2008): 6 km/h con 12–14 % ≈ 10–11 MET.
 *  - Mujeres ×0,9: su VO2máx por kg es menor (mismo MET = más esfuerzo relativo). En el registro FRIEND (Kaminsky
 *    2015), percentil 50 en cinta: 37,6 frente a 48,0 ml/kg/min a los 20–29 años; 30,2 frente a 42,4 a los 30–39.
 *    El 0,9 es prudente (la diferencia real es mayor) para no frenar de más. X: ×0,95.
 * Correr (planes de correr): el MET de correr al ritmo de 5 km de referencia del nivel y sexo con 2 % de cuesta.
 * Es lo más duro que pide un plan de ese nivel (intervalos al ~100–105 % del ritmo de 5 km, zona I de Daniels;
 * 4×4 al 90–95 % de la FC máxima, Helgerud 2007). Ejemplos: principiante mujer ≈ 8,6 MET; avanzado hombre ≈ 14 MET.
 */
const TOPE_CAMINAR: Record<NivelPlan, number> = { principiante: 6, intermedio: 8.5, avanzado: 11 }
const FACTOR_SEXO: Record<Sexo, number> = { M: 1, F: 0.9, X: 0.95 }
const CUESTA_TOPE_CORRER = 2

export const topeMet = (nivel: NivelPlan, sexo: Sexo, tipo: TipoPlan): number => {
  if (tipo === 'caminar') return Number((TOPE_CAMINAR[nivel] * FACTOR_SEXO[sexo]).toFixed(2))
  return Number(metDe(referenciasDe(nivel, sexo).V, CUESTA_TOPE_CORRER, true).toFixed(2))
}

/* Al recortar caminando se baja primero la velocidad, hasta este piso, y después la cuesta: caminar lento en cuesta
   carga menos la rodilla con el mismo estímulo (Ehlen 2011; Haight 2014, 0,75 m/s ≈ 2,7 km/h). */
const PISO_CAMINAR_KMH = 3

const haciaAbajo = (x: number, paso: number) => Number((Math.floor(x / paso + 1e-6) * paso).toFixed(2))

/** Velocidad (km/h) que da `tope` MET con esa cuesta. */
const velocidadPara = (tope: number, inclPct: number, corre: boolean): number => {
  const g = Math.max(0, inclPct) / 100
  const porMetro = corre ? 0.2 + 0.9 * g : 0.1 + 1.8 * g
  return (((tope - 1) * 3.5) / porMetro) * 0.06
}
/** Cuesta (%) que da `tope` MET a esa velocidad. */
const cuestaPara = (tope: number, kmh: number, corre: boolean): number => {
  const v = kmh / 0.06
  if (v <= 0) return 15
  const extra = ((tope - 1) * 3.5) / v - (corre ? 0.2 : 0.1)
  return (extra / (corre ? 0.9 : 1.8)) * 100
}

export interface Recortado {
  kmh: number
  incl: number
  recortado: boolean
}

/**
 * Deja un tramo por debajo del tope de MET del nivel. Caminando baja primero la velocidad (hasta 3 km/h) y luego la
 * cuesta. Corriendo baja primero la cuesta y luego la velocidad: los planes de inicio a correr van en plano.
 * Es lo inverso de progresar, que sube primero la cuesta y después la velocidad.
 */
export const recortarAlTope = (kmh: number, incl: number, corre: boolean, tope: number, velMin = 0): Recortado => {
  const cabe = (v: number, i: number) => metDe(v, i, corre) <= tope + 1e-9
  if (cabe(kmh, incl)) return { kmh, incl, recortado: false }
  let v = kmh
  let i = incl
  if (!corre) {
    v = Math.max(Math.min(kmh, PISO_CAMINAR_KMH), haciaAbajo(velocidadPara(tope, i, false), 0.1))
    if (!cabe(v, i)) i = Math.max(0, Math.floor(cuestaPara(tope, v, false) + 1e-6))
  } else {
    i = Math.max(0, Math.min(incl, Math.floor(cuestaPara(tope, v, true) + 1e-6)))
  }
  if (!cabe(v, i)) v = haciaAbajo(velocidadPara(tope, i, corre), 0.1)
  return { kmh: Math.max(velMin, v), incl: i, recortado: true }
}
