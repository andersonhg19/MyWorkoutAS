/* Coco, la mascota: un cocker spaniel con cuerpo de persona y ropa de gimnasio.
   Es un SVG con animaciones SMIL: se mueve como un GIF, pesa unos pocos KB y se ve nítido a cualquier tamaño. */
import React, { useMemo } from 'react'

import { Image, View } from 'react-native'

import { RADIO, useColores } from '@tema'

import { Texto } from './Texto'

export type Pose = 'hola' | 'corre' | 'celebra' | 'pesa' | 'descansa'

const PELO = '#E3A657'
const OREJA = '#B5652B'
const CREMA = '#F8DEB2'
const OSCURO = '#2A170B'
const CAMISETA = ['#FF8A00', '#FF2E63']
const SHORT = '#262636'

/** Giro en bucle alrededor de un punto. */
const giro = (valores: number[], x: number, y: number, dur: number) =>
  `<animateTransform attributeName="transform" type="rotate" dur="${dur}s" repeatCount="indefinite"
    values="${valores.map((v) => `${v} ${x} ${y}`).join(';')}"/>`
const salto = (alto: number, dur: number) =>
  `<animateTransform attributeName="transform" type="translate" dur="${dur}s" repeatCount="indefinite"
    values="0 0;0 ${-alto};0 0"/>`

interface Miembros {
  /** Ángulos en grados; 0 = colgando hacia abajo. */
  brazoIzq: number[]
  brazoDer: number[]
  piernaIzq: number[]
  piernaDer: number[]
  dur: number
  salto: number
  inclinar: number
  pesas: boolean
  ojosCerrados: boolean
}

const POSES: Record<Pose, Miembros> = {
  hola: {
    brazoIzq: [12],
    brazoDer: [-150, -118, -150],
    piernaIzq: [4],
    piernaDer: [-4],
    dur: 0.7,
    salto: 3,
    inclinar: 0,
    pesas: false,
    ojosCerrados: false,
  },
  corre: {
    brazoIzq: [-40, 40, -40],
    brazoDer: [40, -40, 40],
    piernaIzq: [28, -28, 28],
    piernaDer: [-28, 28, -28],
    dur: 0.55,
    salto: 6,
    inclinar: 7,
    pesas: false,
    ojosCerrados: false,
  },
  celebra: {
    brazoIzq: [118, 140, 118],
    brazoDer: [-118, -140, -118],
    piernaIzq: [10],
    piernaDer: [-10],
    dur: 0.7,
    salto: 14,
    inclinar: 0,
    pesas: false,
    ojosCerrados: true,
  },
  pesa: {
    brazoIzq: [118, 168, 118],
    brazoDer: [-118, -168, -118],
    piernaIzq: [8],
    piernaDer: [-8],
    dur: 1.3,
    salto: 2,
    inclinar: 0,
    pesas: true,
    ojosCerrados: false,
  },
  descansa: {
    brazoIzq: [10],
    brazoDer: [-10],
    piernaIzq: [4],
    piernaDer: [-4],
    dur: 3.2,
    salto: 2,
    inclinar: 0,
    pesas: false,
    ojosCerrados: true,
  },
}

const brazo = (x: number, angulos: number[], dur: number, pesas: boolean) => `
  <g transform="rotate(${angulos[0]} ${x} 120)">
    ${angulos.length > 1 ? giro(angulos, x, 120, dur) : ''}
    <rect x="${x - 7.5}" y="116" width="15" height="44" rx="7.5" fill="${PELO}"/>
    <circle cx="${x}" cy="162" r="9.5" fill="${CREMA}"/>
    ${
      pesas
        ? `<rect x="${x - 17}" y="159" width="34" height="5" rx="2" fill="#9A9AB0"/>
           <rect x="${x - 21}" y="152" width="8" height="19" rx="3" fill="#3A3A4E"/>
           <rect x="${x + 13}" y="152" width="8" height="19" rx="3" fill="#3A3A4E"/>`
        : ''
    }
  </g>`

const pierna = (x: number, angulos: number[], dur: number) => `
  <g transform="rotate(${angulos[0]} ${x} 172)">
    ${angulos.length > 1 ? giro(angulos, x, 172, dur) : ''}
    <rect x="${x - 8}" y="170" width="16" height="38" rx="8" fill="${PELO}"/>
    <path d="M${x - 12} 212 q0 -10 12 -10 q14 0 16 10 z" fill="#F5F5FA"/>
    <rect x="${x - 12}" y="210" width="28" height="4" rx="2" fill="#FF2E63"/>
  </g>`

const ojo = (x: number, cerrado: boolean) =>
  cerrado
    ? `<path d="M${x - 7} 72 q7 -8 14 0" stroke="${OSCURO}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`
    : `<ellipse cx="${x}" cy="70" rx="6.5" ry="7.5" fill="${OSCURO}">
         <animate attributeName="ry" dur="4.5s" repeatCount="indefinite" values="7.5;7.5;0.8;7.5" keyTimes="0;0.92;0.96;1"/>
       </ellipse>
       <circle cx="${x + 2.2}" cy="67.5" r="2.2" fill="#fff"/>`

/** Oreja larga y ondulada, el rasgo del cocker. `lado` = -1 izquierda, 1 derecha. */
const oreja = (lado: number, dur: number) => {
  const x = (v: number) => 100 + lado * v
  return `<path fill="${OREJA}" d="M${x(36)} 46 C${x(58)} 54 ${x(62)} 92 ${x(57)} 120
    C${x(55)} 131 ${x(47)} 134 ${x(42)} 127 C${x(38)} 134 ${x(29)} 132 ${x(27)} 123
    C${x(23)} 104 ${x(24)} 70 ${x(28)} 52 Z">
    ${giro([0, lado * 4, 0], x(32), 50, dur * 2)}
  </path>`
}

export const svgCoco = (pose: Pose): string => {
  const m = POSES[pose]
  const brazos = brazo(73, m.brazoIzq, m.dur, m.pesas) + brazo(127, m.brazoDer, m.dur, m.pesas)
  /* Con los brazos en alto, van encima de la cabeza para que no los tapen las orejas. */
  const arriba = Math.abs(m.brazoDer[0]) > 90
  const lineas =
    pose === 'corre'
      ? [0, 1, 2]
          .map(
            (i) => `<rect x="${8 + i * 6}" y="${118 + i * 22}" width="${34 - i * 8}" height="4" rx="2"
               fill="#FF8A00" opacity="0.7">
               <animate attributeName="x" dur="0.6s" repeatCount="indefinite" values="${14 + i * 6};${2 + i * 6};${14 + i * 6}"/>
             </rect>`,
          )
          .join('')
      : ''
  const confeti =
    pose === 'celebra'
      ? ['#FF8A00', '#FF2E63', '#2EE6A6', '#7C5CFF', '#FFC94D', '#2EC7E6']
          .map((color, i) => {
            const x = 20 + i * 32
            return `<rect x="${x}" y="-10" width="7" height="11" rx="2" fill="${color}">
              <animateTransform attributeName="transform" type="translate" dur="${1.4 + (i % 3) * 0.3}s"
                repeatCount="indefinite" begin="${i * 0.2}s" values="0 0;${i % 2 ? 10 : -10} 230"/>
            </rect>`
          })
          .join('')
      : ''
  const toalla =
    pose === 'descansa'
      ? `<path d="M74 112 q26 18 52 0 l-4 30 q-4 6 -8 0 l2 -20 q-14 6 -28 0 l2 20 q-4 6 -8 0 z" fill="#2EE6A6"/>`
      : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240">
  <defs>
    <linearGradient id="c" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${CAMISETA[0]}"/><stop offset="1" stop-color="${CAMISETA[1]}"/>
    </linearGradient>
  </defs>
  ${confeti}
  <ellipse cx="100" cy="230" rx="48" ry="6" fill="#000" opacity="0.35"/>
  ${lineas}
  <g>
    ${salto(m.salto, m.dur)}
    <g transform="rotate(${m.inclinar} 100 200)">
      <path d="M128 158 q18 -4 16 -22" stroke="${PELO}" stroke-width="9" fill="none" stroke-linecap="round">
        ${giro([-12, 14, -12], 128, 158, 0.5)}
      </path>
      ${pierna(89, m.piernaIzq, m.dur)}
      ${pierna(111, m.piernaDer, m.dur)}
      <path d="M74 158 h52 v18 q-14 8 -26 -2 q-12 10 -26 2 z" fill="${SHORT}"/>
      <rect x="70" y="108" width="60" height="58" rx="22" fill="url(#c)"/>
      <path d="M104 122 l-12 18 h9 l-5 14 l13 -19 h-9 z" fill="#fff" opacity="0.9"/>
      ${toalla}
      ${arriba ? '' : brazos}
      <g>
        <ellipse cx="100" cy="72" rx="44" ry="40" fill="${PELO}"/>
        <circle cx="86" cy="34" r="9" fill="${PELO}"/><circle cx="100" cy="31" r="10" fill="${PELO}"/>
        <circle cx="114" cy="34" r="9" fill="${PELO}"/>
        <path d="M58 52 q42 -18 84 0 l-2 10 q-40 -15 -80 0 z" fill="#FF2E63"/>
        ${oreja(-1, m.dur)}${oreja(1, m.dur)}
        <circle cx="74" cy="86" r="7" fill="#FF6B8A" opacity="0.35"/>
        <circle cx="126" cy="86" r="7" fill="#FF6B8A" opacity="0.35"/>
        <ellipse cx="100" cy="91" rx="23" ry="16" fill="${CREMA}"/>
        ${ojo(84, m.ojosCerrados)}${ojo(116, m.ojosCerrados)}
        <ellipse cx="100" cy="83" rx="8.5" ry="6" fill="${OSCURO}"/>
        <ellipse cx="97.5" cy="81" rx="2.5" ry="1.6" fill="#fff" opacity="0.7"/>
        <path d="M89 94 q11 10 22 0" stroke="${OSCURO}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
        ${pose === 'celebra' || pose === 'corre' ? '<path d="M96 98 q4 10 8 0 z" fill="#FF6B8A"/>' : ''}
      </g>
      ${arriba ? brazos : ''}
    </g>
  </g>
</svg>`
}

const FRASE: Record<Pose, string> = {
  hola: 'Coco saluda',
  corre: 'Coco corre',
  celebra: 'Coco celebra',
  pesa: 'Coco levanta pesas',
  descansa: 'Coco descansa',
}

interface Props {
  pose?: Pose
  tam?: number
  /** Lo que dice, en un globo al lado. */
  dice?: string
}

export const Coco: React.FC<Props> = ({ pose = 'hola', tam = 120, dice }) => {
  const c = useColores()
  const uri = useMemo(() => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgCoco(pose))}`, [pose])
  const figura = (
    <Image
      source={{ uri }}
      accessibilityLabel={FRASE[pose]}
      style={{ width: tam, height: (tam * 240) / 200 }}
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
        }}
      >
        <Texto tam={16}>{dice}</Texto>
      </View>
    </View>
  )
}
