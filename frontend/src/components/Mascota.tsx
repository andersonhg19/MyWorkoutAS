/* Chadacami, la mascota: un perro joven (ni cachorro ni viejo) de caricatura clásica, macho y deportista.
   Formas redondas y simples con contorno oscuro limpio, cabeza en forma de frijol con hocico largo color
   crema y nariz grande, ojos ovalados altos con pupilas grandes, orejas caídas color chocolate (una con la
   punta doblada) y una mancha oscura sobre el ojo derecho que lo hace reconocible. Va semierguido como en
   los dibujos animados: anda en dos patas cortas, pero sus brazos son patas delanteras sin dedos ni guantes.
   Ropa de deporte con los colores de la app: camiseta sin mangas verde lima con su número 7, short negro con
   franja lima, zapatillas de correr blancas, banda cian en la cabeza y muñequera lima.
   Cada pose es una acción animada (SMIL) con estiramiento y aplastamiento sutil; si la persona pidió menos
   movimiento, la pose queda quieta en su mejor cuadro. Pesa pocos KB y no descarga nada. */
import React, { useMemo } from 'react'

import { Image, View } from 'react-native'

import { RADIO, useColores } from '@tema'

import { useMenosMovimiento } from './Movimiento'
import { Texto } from './Texto'

export type Pose = 'hola' | 'corre' | 'celebra' | 'pesa' | 'descansa' | 'come' | 'piensa' | 'anima'
export const POSES: Pose[] = ['hola', 'corre', 'celebra', 'pesa', 'descansa', 'come', 'piensa', 'anima']
export const NOMBRE_MASCOTA = 'Chadacami'

const ANCHO = 240
const ALTO = 280

const PELO = '#D98A3D'
const PELO_LUZ = '#F0B266'
const CHOCO = '#7A3F1C'
const CHOCO_LUZ = '#A2592A'
const CREMA = '#FCE4BE'
const LINEA = '#1E130B'
const LIMA = '#A6F43C'
const LIMA_OSC = '#5E9A14'
const CIAN = '#2EC7E6'
const SHORT = '#1D2128'
const ZAPA = '#F4F6F8'
const ROSA = '#FF6B8A'
const BOCA = '#5A1A1E'
/* Contorno: grueso para que se lea a 60 px. */
const T = (grueso = 3.6) => `stroke="${LINEA}" stroke-width="${grueso}" stroke-linejoin="round" stroke-linecap="round"`

const curva = (n: number) => Array.from({ length: n }, () => '0.45 0 0.55 1').join(';')

/** Gira alrededor de (0,0) del grupo, en bucle y con curva suave. */
const giro = (valores: number[], dur: number, empieza = 0) =>
  valores.length < 2
    ? ''
    : `<animateTransform attributeName="transform" type="rotate" additive="sum" dur="${dur}s" begin="${empieza}s" repeatCount="indefinite" calcMode="spline" keySplines="${curva(valores.length - 1)}" values="${valores.join(';')}"/>`

const mover = (valores: string[], dur: number, tipo: 'translate' | 'scale' = 'translate') =>
  valores.length < 2
    ? ''
    : `<animateTransform attributeName="transform" type="${tipo}" additive="sum" dur="${dur}s" repeatCount="indefinite" calcMode="spline" keySplines="${curva(valores.length - 1)}" values="${valores.join(';')}"/>`

/** Miembro que cuelga desde (x,y); 0° = abajo, positivo = hacia la izquierda de la pantalla. */
const miembro = (x: number, y: number, angulos: number[], dur: number, dibujo: string) =>
  `<g transform="translate(${x} ${y}) rotate(${angulos[0]})"><g>${giro(
    angulos.map((a) => a - angulos[0]),
    dur,
  )}${dibujo}</g></g>`

/** Pata delantera: corta, sin dedos; termina en una almohadilla redonda. */
const brazo = (largo: number, muneca: boolean, objeto: string) => `
  <rect x="-7.5" y="-6" width="15" height="${largo + 6}" rx="7.5" fill="${PELO}" ${T()}/>
  ${muneca ? `<rect x="-9" y="${largo - 14}" width="18" height="8" rx="3" fill="${LIMA}" ${T(2.6)}/>` : ''}
  <ellipse cx="0" cy="${largo}" rx="10.5" ry="9.5" fill="${PELO_LUZ}" ${T()}/>
  <path d="M-3.5 ${largo + 5} v3 M3.5 ${largo + 5} v3" stroke="${CHOCO}" stroke-width="2" stroke-linecap="round"/>
  ${objeto}`

/** Pata trasera con zapatilla de correr; `lado` orienta la punta hacia afuera. */
const pierna = (lado: 1 | -1) => `
  <rect x="-8.5" y="-4" width="17" height="32" rx="8" fill="${PELO}" ${T()}/>
  <g transform="translate(${lado * 4} 30)">
    <path d="M${-13 * lado} 4 q0 -12 ${12 * lado} -12 q${14 * lado} 0 ${16 * lado} 12 z" fill="${ZAPA}" ${T()}/>
    <path d="M${-15 * lado} 3 h${33 * lado} v4 q0 4 -4 4 h${-25 * lado} q-4 0 -4 -4 z" fill="${LIMA}" ${T(2.8)}/>
    <path d="M${-3 * lado} -6 l${6 * lado} 5" stroke="${LIMA_OSC}" stroke-width="2.4" stroke-linecap="round"/>
  </g>`

/** Oreja caída color chocolate; la derecha lleva la punta doblada. */
const oreja = (lado: 1 | -1, angulos: number[], dur: number) =>
  `<g transform="translate(${120 + lado * 42} 62)"><g>${giro(angulos, dur)}
    <path d="M${-lado * 6} -6 C${lado * 22} -10 ${lado * 30} 16 ${lado * 28} 44 C${lado * 27} 62 ${lado * 14} 70 ${lado * 4} 62 C${-lado * 6} 52 ${-lado * 8} 24 ${-lado * 6} -6 Z" fill="${CHOCO}" ${T()}/>
    ${
      lado === 1
        ? `<path d="M${lado * 6} 50 q${lado * 14} -6 ${lado * 22} -4 q-2 14 -14 18 q-8 -4 -8 -14 z" fill="${CHOCO_LUZ}" ${T(2.6)}/>`
        : `<path d="M${lado * 6} 16 q${lado * 8} 16 ${lado * 6} 34" stroke="${CHOCO_LUZ}" stroke-width="4" fill="none" stroke-linecap="round"/>`
    }
  </g></g>`

/** Sentado, las zapatillas se ven de frente, con la suela hacia quien mira. */
const suela = (lado: 1 | -1) => `<g transform="translate(${120 + lado * 20} 248) rotate(${lado * 18})">
    <ellipse cx="0" cy="0" rx="11" ry="14" fill="${ZAPA}" ${T()}/>
    <ellipse cx="0" cy="1" rx="6.5" ry="9" fill="${LIMA}" ${T(2.2)}/>
    <path d="M-4 -2 h8 M-4 4 h8" stroke="${LIMA_OSC}" stroke-width="2" stroke-linecap="round"/>
  </g>`

type Ojos = 'abiertos' | 'felices' | 'cerrados' | 'fuerza' | 'arriba'
type Boca = 'sonrisa' | 'abierta' | 'esfuerzo' | 'mastica' | 'grita'

const ojos = (tipo: Ojos, dur: number) => {
  if (tipo === 'felices')
    return `<path d="M98 86 q8 -12 16 0 M126 86 q8 -12 16 0" stroke="${LINEA}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`
  if (tipo === 'cerrados')
    return `<path d="M98 84 q8 7 16 0 M126 84 q8 7 16 0" stroke="${LINEA}" stroke-width="4" fill="none" stroke-linecap="round"/>`
  if (tipo === 'fuerza')
    return `<path d="M98 76 l15 7 l-15 7 M142 76 l-15 7 l15 7" stroke="${LINEA}" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
  const dy = tipo === 'arriba' ? -5 : 2
  const ojo = (x: number, mira: number) => `
      <ellipse cx="${x}" cy="82" rx="10" ry="14" fill="#fff" ${T(3)}/>
      <ellipse cx="${x + mira}" cy="${84 + dy}" rx="5.5" ry="8" fill="${LINEA}">
        <animate attributeName="ry" dur="${Math.max(3.2, dur * 4)}s" repeatCount="indefinite" values="8;8;1;8" keyTimes="0;0.9;0.95;1"/>
      </ellipse>
      <circle cx="${x + mira + 2}" cy="${80 + dy}" r="2.2" fill="#fff"/>`
  return ojo(107, 1.5) + ojo(133, -1.5)
}

const cejas = (o: Ojos) =>
  o === 'fuerza'
    ? `<path d="M96 68 l17 7 M144 68 l-17 7" stroke="${CHOCO}" stroke-width="5" stroke-linecap="round"/>`
    : o === 'arriba'
      ? `<path d="M97 62 q9 -6 18 0 M125 60 q9 -2 18 6" stroke="${CHOCO}" stroke-width="5" fill="none" stroke-linecap="round"/>`
      : `<path d="M97 ${o === 'abiertos' ? 63 : 68} q9 -5 18 -1 M125 ${o === 'abiertos' ? 62 : 67} q9 -4 18 1" stroke="${CHOCO}" stroke-width="5" fill="none" stroke-linecap="round"/>`

const boca = (b: Boca, dur: number) => {
  if (b === 'sonrisa')
    return `<path d="M120 112 v5 M104 114 q16 14 32 0" stroke="${LINEA}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`
  if (b === 'esfuerzo')
    return `<path d="M120 112 v3 M106 118 h28 v7 h-28 z" fill="#fff" ${T(3)}/>
      <path d="M113 118 v7 M120 118 v7 M127 118 v7" stroke="${LINEA}" stroke-width="1.6"/>`
  if (b === 'mastica')
    return `<g>${mover(['0 0', '0 2', '0 0'], dur / 2)}<path d="M120 112 v4 M108 118 q6 6 12 0 q6 6 12 0" stroke="${LINEA}" stroke-width="3.2" fill="none" stroke-linecap="round"/></g>`
  const alto = b === 'grita' ? 22 : 16
  return `<path d="M120 112 v3 M104 115 q16 6 32 0 q-2 ${alto} -16 ${alto} q-14 0 -16 -${alto} z" fill="${BOCA}" ${T(3)}/>
    <g>${mover(['0 0', '0 2', '0 0'], b === 'grita' ? dur / 2 : dur)}<path d="M112 ${116 + alto * 0.45} q8 -5 16 0 v4 q0 8 -8 8 q-8 0 -8 -8 z" fill="${ROSA}"/></g>`
}

const cabeza = (o: Ojos, b: Boca, orejas: number[], dur: number) => `
  ${oreja(-1, orejas, dur)}
  ${oreja(
    1,
    orejas.map((x) => -x),
    dur,
  )}
  <path d="M120 40 C158 40 172 62 170 86 C168 112 150 132 120 134 C90 132 72 112 70 86 C68 62 82 40 120 40 Z" fill="url(#pelo)" ${T()}/>
  <ellipse cx="135" cy="80" rx="15" ry="19" fill="${CHOCO_LUZ}" opacity="0.9"/>
  <path d="M74 58 Q120 30 166 58" stroke="${CIAN}" stroke-width="11" fill="none" stroke-linecap="round"/>
  <path d="M76 58 Q120 31 164 58" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity="0.85"/>
  ${cejas(o)}
  <path d="M120 90 C143 90 152 104 150 118 C148 134 136 145 120 145 C104 145 92 134 90 118 C88 104 97 90 120 90 Z" fill="${CREMA}" ${T()}/>
  ${ojos(o, dur)}
  <g transform="translate(0 3)">${boca(b, dur)}</g>
  <ellipse cx="120" cy="103" rx="12" ry="8.5" fill="${LINEA}"/>
  <ellipse cx="116" cy="100" rx="4" ry="2.2" fill="#fff" opacity="0.7"/>
  <ellipse cx="96" cy="112" rx="5" ry="3" fill="#FF8A6A" opacity="0.45"/>
  <ellipse cx="144" cy="112" rx="5" ry="3" fill="#FF8A6A" opacity="0.45"/>`

interface Accion {
  /** Movimiento de todo el cuerpo: desplazamiento y estiramiento en bucle. */
  saltos: string[]
  estira: string[]
  dur: number
  inclinar: number
  brazoIzq: number[]
  brazoDer: number[]
  piernaIzq: number[]
  piernaDer: number[]
  orejas: number[]
  cola: number[]
  cabeza: number[]
  ojos: Ojos
  boca: Boca
  sentado?: boolean
  /** Lo que lleva en la pata izquierda (de la pantalla) y en la derecha. */
  enIzq?: string
  enDer?: string
}

const mancuerna = `<g transform="translate(0 36)"><rect x="-15" y="-2.5" width="30" height="5" rx="2.5" fill="#9AA3B5" stroke="${LINEA}" stroke-width="2"/>
    <rect x="-20" y="-8" width="8" height="16" rx="3" fill="#2B2D3A" stroke="${LINEA}" stroke-width="2"/><rect x="12" y="-8" width="8" height="16" rx="3" fill="#2B2D3A" stroke="${LINEA}" stroke-width="2"/></g>`

const manzana = `<g transform="translate(0 44)"><path d="M0 -8 c-6 -5 -15 -2 -15 7 c0 9 7 16 15 13 c8 3 15 -4 15 -13 c0 -9 -9 -12 -15 -7 z" fill="#FF4D5E" stroke="${LINEA}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M0 -8 q1 -6 4 -8" stroke="${LINEA}" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M3 -13 q8 -4 10 2 q-6 3 -10 -2 z" fill="${LIMA}" stroke="${LINEA}" stroke-width="1.8"/>
    <ellipse cx="-6" cy="-1" rx="3" ry="4" fill="#fff" opacity="0.5"/></g>`

const ACCIONES: Record<Pose, Accion> = {
  /* Saluda con la pata en alto, ladea la cabeza y mueve la cola. */
  hola: {
    saltos: ['0 0', '0 -3', '0 0'],
    estira: ['1 1', '0.98 1.03', '1 1'],
    dur: 1,
    inclinar: 0,
    brazoIzq: [14],
    brazoDer: [-150, -118, -150],
    piernaIzq: [4],
    piernaDer: [-4],
    orejas: [0, 5, 0],
    cola: [-25, 25, -25],
    cabeza: [0, 6, 0, -4, 0],
    ojos: 'abiertos',
    boca: 'abierta',
  },
  /* Trota: piernas que se cruzan, brazos que bracean, orejas al viento y polvo en el piso. */
  corre: {
    saltos: ['0 0', '0 -8', '0 0', '0 -8', '0 0'],
    estira: ['1.03 0.97', '0.97 1.04', '1.03 0.97', '0.97 1.04', '1.03 0.97'],
    dur: 0.56,
    inclinar: 5,
    brazoIzq: [40, -10, 40],
    brazoDer: [10, -40, 10],
    piernaIzq: [24, -22, 24],
    piernaDer: [-22, 24, -22],
    orejas: [-12, 14, -12],
    cola: [-30, 30, -30],
    cabeza: [0, 3, 0],
    ojos: 'felices',
    boca: 'abierta',
  },
  /* Salta con los brazos arriba; al caer se aplasta como en los dibujos animados. */
  celebra: {
    saltos: ['0 0', '0 -34', '0 -34', '0 0', '0 0'],
    estira: ['1.1 0.88', '0.93 1.08', '1 1', '1.12 0.87', '1 1'],
    dur: 0.9,
    inclinar: 0,
    brazoIzq: [150, 165, 150],
    brazoDer: [-150, -165, -150],
    piernaIzq: [12, 30, 12],
    piernaDer: [-12, -30, -12],
    orejas: [12, -28, 12],
    cola: [-35, 35, -35],
    cabeza: [0],
    ojos: 'felices',
    boca: 'grita',
  },
  /* Sentadilla con mancuernas: baja, sube y abre los brazos. Cara de esfuerzo. */
  pesa: {
    saltos: ['0 0', '0 10', '0 0'],
    estira: ['1 1', '1.06 0.93', '1 1'],
    dur: 1.6,
    inclinar: 0,
    brazoIzq: [24, 95, 24],
    brazoDer: [-24, -95, -24],
    piernaIzq: [6, 24, 6],
    piernaDer: [-6, -24, -6],
    orejas: [0, 8, 0],
    cola: [-10, 10, -10],
    cabeza: [0],
    ojos: 'fuerza',
    boca: 'esfuerzo',
    enIzq: mancuerna,
    enDer: mancuerna,
  },
  /* Sentado con la toalla al cuello, respirando lento y dormitando. */
  descansa: {
    saltos: ['0 0'],
    estira: ['1 1', '1.03 0.98', '1 1'],
    dur: 3,
    inclinar: 0,
    brazoIzq: [14],
    brazoDer: [-14],
    piernaIzq: [0],
    piernaDer: [0],
    orejas: [0, 3, 0],
    cola: [-6, 6, -6],
    cabeza: [8, 11, 8],
    ojos: 'cerrados',
    boca: 'sonrisa',
    sentado: true,
  },
  /* Se come una manzana a mordiscos, feliz: para cuando termina el ayuno o anota una comida. */
  come: {
    saltos: ['0 0', '0 -2', '0 0'],
    estira: ['1 1', '1.02 0.98', '1 1'],
    dur: 0.8,
    inclinar: 0,
    brazoIzq: [18],
    brazoDer: [-158, -150, -158],
    piernaIzq: [4],
    piernaDer: [-4],
    orejas: [0, 4, 0],
    cola: [-20, 20, -20],
    cabeza: [-4, 2, -4],
    ojos: 'felices',
    boca: 'mastica',
    enDer: manzana,
  },
  /* Se rasca la barbilla mirando arriba, con una burbuja de idea: para elegir plan o cargar datos. */
  piensa: {
    saltos: ['0 0'],
    estira: ['1 1', '1 1.015', '1 1'],
    dur: 2,
    inclinar: 0,
    brazoIzq: [20],
    brazoDer: [148, 140, 148],
    piernaIzq: [4],
    piernaDer: [-4],
    orejas: [0, 3, 0],
    cola: [-10, 10, -10],
    cabeza: [-6, -9, -6],
    ojos: 'arriba',
    boca: 'sonrisa',
  },
  /* Anima con el puño en alto, gritando "¡vamos!": durante el entrenamiento o antes de una prueba. */
  anima: {
    saltos: ['0 0', '0 -5', '0 0'],
    estira: ['1 1', '0.97 1.04', '1 1'],
    dur: 0.6,
    inclinar: 0,
    brazoIzq: [12],
    brazoDer: [-165, -140, -165],
    piernaIzq: [8],
    piernaDer: [-8],
    orejas: [-6, 10, -6],
    cola: [-30, 30, -30],
    cabeza: [0, -4, 0],
    ojos: 'abiertos',
    boca: 'grita',
  },
}

const extras = (pose: Pose, dur: number) => {
  if (pose === 'corre')
    return `<g stroke-linecap="round" stroke-width="5">
        <path d="M18 160 h30" stroke="${LIMA}"><animate attributeName="opacity" dur="${dur}s" repeatCount="indefinite" values="1;0.2;1"/></path>
        <path d="M8 186 h38" stroke="${CIAN}"><animate attributeName="opacity" dur="${dur}s" begin="0.15s" repeatCount="indefinite" values="1;0.2;1"/></path>
        <path d="M20 212 h24" stroke="${LIMA}"><animate attributeName="opacity" dur="${dur}s" begin="0.3s" repeatCount="indefinite" values="1;0.2;1"/></path>
      </g>
      ${[0, 1]
        .map(
          (i) => `<circle cx="${92 - i * 18}" cy="262" r="6" fill="#ffffff" opacity="0">
        <animate attributeName="opacity" dur="${dur}s" begin="${i * dur * 0.5}s" repeatCount="indefinite" values="0.5;0"/>
        <animate attributeName="r" dur="${dur}s" begin="${i * dur * 0.5}s" repeatCount="indefinite" values="3;10"/>
        <animate attributeName="cx" dur="${dur}s" begin="${i * dur * 0.5}s" repeatCount="indefinite" values="${100 - i * 10};${70 - i * 10}"/>
      </circle>`,
        )
        .join('')}`
  if (pose === 'celebra')
    return (
      ['#FF2E63', '#FFC94D', LIMA, CIAN, '#FF8A00', LIMA, '#FFC94D', '#FF2E63']
        .map((color, i) => {
          const x = 18 + i * 29
          const y0 = 20 + ((i * 53) % 170)
          return `<rect x="${x}" y="${y0}" width="7" height="12" rx="2" fill="${color}" transform="rotate(${i * 40} ${x} ${y0})">
          <animate attributeName="y" dur="${1.4 + (i % 3) * 0.3}s" begin="${-i * 0.17}s" repeatCount="indefinite" values="-10;250"/>
        </rect>`
        })
        .join('') +
      `<path d="M30 60 l4 10 l10 2 l-8 6 l2 10 l-8 -5 l-8 5 l2 -10 l-8 -6 l10 -2 z" fill="#FFC94D" stroke="${LINEA}" stroke-width="2"/>`
    )
  if (pose === 'pesa')
    return `<path d="M178 52 q6 10 0 14 q-6 -4 0 -14 z" fill="#7FD8F5"><animate attributeName="opacity" dur="${dur}s" repeatCount="indefinite" values="0;1;0"/>
        <animateTransform attributeName="transform" type="translate" dur="${dur}s" repeatCount="indefinite" values="0 0;4 18"/></path>`
  if (pose === 'descansa')
    return `<g font-family="Arial, sans-serif" font-weight="bold" fill="${CIAN}">
        ${[0, 1, 2]
          .map(
            (i) => `<text x="${170 + i * 14}" y="${60 - i * 16}" font-size="${16 + i * 6}" opacity="${0.9 - i * 0.25}">z
          <animate attributeName="opacity" dur="${dur}s" begin="${i}s" repeatCount="indefinite" values="0;1;0"/>
          <animateTransform attributeName="transform" type="translate" dur="${dur}s" begin="${i}s" repeatCount="indefinite" values="0 0;8 -14"/></text>`,
          )
          .join('')}
      </g>`
  if (pose === 'come')
    return [0, 1]
      .map(
        (
          i,
        ) => `<path d="M${180 + i * 22} ${150 - i * 30} c-4 -6 -12 -2 -8 4 l8 8 l8 -8 c4 -6 -4 -10 -8 -4 z" fill="#FF6B8A" stroke="${LINEA}" stroke-width="2">
        <animateTransform attributeName="transform" type="translate" dur="1.6s" begin="${i * 0.8}s" repeatCount="indefinite" values="0 0;0 -16"/>
        <animate attributeName="opacity" dur="1.6s" begin="${i * 0.8}s" repeatCount="indefinite" values="1;0"/></path>`,
      )
      .join('')
  if (pose === 'piensa')
    return `<circle cx="168" cy="44" r="4" fill="#fff" stroke="${LINEA}" stroke-width="2"/>
      <circle cx="180" cy="30" r="6" fill="#fff" stroke="${LINEA}" stroke-width="2"/>
      <g><ellipse cx="204" cy="16" rx="24" ry="14" fill="#fff" stroke="${LINEA}" stroke-width="2.4"/>
        ${[0, 1, 2]
          .map(
            (i) => `<circle cx="${194 + i * 10}" cy="16" r="3" fill="${LIMA_OSC}">
          <animate attributeName="opacity" dur="1.2s" begin="${i * 0.3}s" repeatCount="indefinite" values="0.3;1;0.3"/></circle>`,
          )
          .join('')}</g>`
  if (pose === 'anima')
    return `<g stroke="${LIMA}" stroke-width="4.5" stroke-linecap="round">
        <path d="M188 30 l10 -10 M196 50 l14 -4 M176 18 l2 -14"><animate attributeName="opacity" dur="${dur}s" repeatCount="indefinite" values="1;0.2;1"/></path>
      </g>`
  return ''
}

/** Quita toda animación SMIL: la pose queda en su primer cuadro. */
const sinAnimar = (svg: string) => svg.replace(/<animate(Transform)?\b[^>]*\/>/g, '')

export const svgMascota = (pose: Pose, ritmo = 1, quieto = false): string => {
  const base = ACCIONES[pose] ?? ACCIONES.hola
  const a = { ...base, dur: base.dur / Math.min(2.5, Math.max(0.4, ritmo)) }
  const s = a.sentado ? 28 : 0
  const piso = 258
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ANCHO} ${ALTO}">
  <defs>
    <radialGradient id="pelo" cx="0.38" cy="0.3" r="0.8"><stop offset="0" stop-color="${PELO_LUZ}"/><stop offset="1" stop-color="${PELO}"/></radialGradient>
    <radialGradient id="aura" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="${LIMA}" stop-opacity="0.28"/><stop offset="1" stop-color="${LIMA}" stop-opacity="0"/></radialGradient>
    <clipPath id="torso"><ellipse cx="120" cy="${184 + s}" rx="33" ry="${38 - s * 0.4}"/></clipPath>
  </defs>
  <circle cx="120" cy="150" r="118" fill="url(#aura)"/>
  <ellipse cx="120" cy="${piso + 6}" rx="50" ry="7" fill="#000" opacity="0.3">
    ${a.saltos.length > 1 ? `<animate attributeName="rx" dur="${a.dur}s" repeatCount="indefinite" values="${a.saltos.map((v) => 50 + Number(v.split(' ')[1]) * 0.5).join(';')}"/>` : ''}
  </ellipse>
  ${extras(pose, a.dur)}
  <g>${mover(a.saltos, a.dur)}
   <g transform="translate(120 ${piso})"><g>${mover(a.estira, a.dur, 'scale')}<g transform="translate(-120 ${-piso}) rotate(${a.inclinar} 120 ${piso})">
    <g transform="translate(146 ${206 + s})"><g>${giro(a.cola, a.dur * 0.5)}
      <path d="M0 0 C14 -4 24 -18 22 -36 C30 -30 32 -10 16 6 Z" fill="${PELO}" ${T()}/>
      <path d="M22 -36 C30 -30 31 -22 28 -18 C24 -22 22 -28 22 -36 Z" fill="${CREMA}"/>
    </g></g>
    ${a.sentado ? '' : miembro(107, 224, a.piernaIzq, a.dur, pierna(-1)) + miembro(133, 224, a.piernaDer, a.dur, pierna(1))}
    <rect x="109" y="${124 + s}" width="22" height="32" rx="9" fill="${PELO}" ${T()}/>
    <ellipse cx="120" cy="${184 + s}" rx="33" ry="${38 - s * 0.4}" fill="url(#pelo)"/>
    <g clip-path="url(#torso)">
      <path d="M80 ${150 + s} h18 q4 14 22 14 q18 0 22 -14 h18 v80 h-80 z" fill="${LIMA}"/>
      <path d="M98 ${150 + s} q4 14 22 14 q18 0 22 -14" stroke="${LIMA_OSC}" stroke-width="3" fill="none"/>
      <path d="M80 ${200 + s} h80 v40 h-80 z" fill="${SHORT}"/>
      <path d="M80 ${200 + s} h80" stroke="${LIMA}" stroke-width="3"/>
    </g>
    <path d="M113 ${176 + s} h15 l-8 18" stroke="${LINEA}" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <ellipse cx="120" cy="${184 + s}" rx="33" ry="${38 - s * 0.4}" fill="none" ${T()}/>
    <path d="M93 ${206 + s} q-2 14 4 18 h20 l3 -6 l3 6 h20 q6 -4 4 -18" fill="${SHORT}" ${T()}/>
    <path d="M90 ${210 + s} q1 8 4 12 M150 ${210 + s} q-1 8 -4 12" stroke="${LIMA}" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${a.sentado ? suela(-1) + suela(1) : ''}
    ${pose === 'descansa' ? `<path d="M90 ${150 + s} q30 22 60 0 l4 14 q-34 22 -68 0 z" fill="#fff" ${T(2.8)}/><path d="M92 ${156 + s} q28 18 56 0" stroke="${CIAN}" stroke-width="3" fill="none"/>` : ''}
    <g transform="translate(120 ${140 + s})"><g>${giro(a.cabeza, a.dur * (pose === 'hola' ? 2 : 1))}<g transform="scale(0.92) translate(-120 -140)">
      ${cabeza(a.ojos, a.boca, a.orejas, a.dur)}
    </g></g></g>
    ${miembro(91, 160 + s, a.brazoIzq, a.dur, brazo(30, false, a.enIzq ?? ''))}
    ${miembro(149, 160 + s, a.brazoDer, a.dur, brazo(30, true, a.enDer ?? ''))}
   </g></g></g>
  </g>
</svg>`
  return quieto ? sinAnimar(svg) : svg
}

const FRASE: Record<Pose, string> = {
  hola: `${NOMBRE_MASCOTA}, el perro deportista, saluda`,
  corre: `${NOMBRE_MASCOTA} corre`,
  celebra: `${NOMBRE_MASCOTA} celebra saltando`,
  pesa: `${NOMBRE_MASCOTA} levanta pesas`,
  descansa: `${NOMBRE_MASCOTA} descansa`,
  come: `${NOMBRE_MASCOTA} come una manzana`,
  piensa: `${NOMBRE_MASCOTA} piensa`,
  anima: `${NOMBRE_MASCOTA} te anima`,
}

interface Props {
  pose?: Pose
  tam?: number
  /** Lo que dice, en un globo al lado. */
  dice?: string
  /** Velocidad de la animación: 1 = normal. En la cinta sigue los km/h reales. */
  ritmo?: number
  /** Sin animación aunque el teléfono no pida menos movimiento. */
  quieto?: boolean
}

/* La persona puede callarla en Perfil: la raíz lo fija en cada render. */
let callada = false
export const callarMascota = (si: boolean) => {
  callada = si
}

export const Mascota: React.FC<Props> = ({ pose = 'hola', tam = 120, dice, ritmo = 1, quieto }) => {
  const c = useColores()
  const menos = useMenosMovimiento()
  const parado = !!quieto || menos
  /* Pasos de 0,25 para no rehacer el dibujo con cada décima de km/h. */
  const paso = Math.round(ritmo * 4) / 4
  const uri = useMemo(
    () => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMascota(pose, paso, parado))}`,
    [pose, paso, parado],
  )
  if (callada && !dice) return null
  const figura = callada ? null : (
    <Image
      source={{ uri }}
      accessibilityLabel={FRASE[pose] ?? NOMBRE_MASCOTA}
      style={{ width: tam, height: (tam * ALTO) / ANCHO }}
      resizeMode="contain"
    />
  )
  if (!dice) return figura
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      {figura}
      <View
        style={{
          flex: 1,
          backgroundColor: c.hundido,
          borderRadius: RADIO.panel,
          borderBottomLeftRadius: 6,
          padding: 14,
          borderWidth: 1,
          borderColor: c.linea,
        }}
      >
        <Texto tam={13} peso="fuerte" color={c.accion}>
          {NOMBRE_MASCOTA}
        </Texto>
        <Texto tam={16}>{dice}</Texto>
      </View>
    </View>
  )
}
