/* Chadacami, la mascota: un cocker spaniel inglés con cuerpo de atleta y ropa de gimnasio.
   Rasgos del cocker: cabeza en domo con frente marcada, hocico ancho y cuadrado, orejas muy largas, bajas y
   onduladas, y flecos en el pelo. Es un SVG con animaciones SMIL: se mueve como un GIF y pesa pocos KB. */
import React, { useMemo } from 'react'

import { Image, View } from 'react-native'

import { RADIO, useColores } from '@tema'

import { Texto } from './Texto'

export type Pose = 'hola' | 'corre' | 'celebra' | 'pesa' | 'descansa'

export const NOMBRE_MASCOTA = 'Chadacami'

const PELO = '#D9963F'
const PELO_LUZ = '#F0BE6E'
const PELO_SOMBRA = '#A9682A'
const OREJA = '#9A5320'
const OREJA_LUZ = '#C27A35'
const HOCICO = '#F6DDB0'
const OSCURO = '#24130A'
const ROPA = ['#FF8A00', '#FF2E63']
const SHORT = '#1E1E2C'

const giro = (valores: number[], x: number, y: number, dur: number, empieza = 0) =>
  `<animateTransform attributeName="transform" type="rotate" dur="${dur}s" begin="${empieza}s" repeatCount="indefinite"
    calcMode="spline" keySplines="${valores
      .slice(1)
      .map(() => '0.45 0 0.55 1')
      .join(';')}" values="${valores.map((v) => `${v} ${x} ${y}`).join(';')}"/>`

interface Miembro {
  /** Hombro o cadera, en grados (0 = colgando). Una lista = animado en bucle. */
  base: number[]
  /** Codo o rodilla, relativo al segmento de arriba. */
  medio: number[]
}
interface Movimiento {
  brazoIzq: Miembro
  brazoDer: Miembro
  piernaIzq: Miembro
  piernaDer: Miembro
  dur: number
  salto: number
  inclinar: number[]
  pesas: boolean
  ojos: 'abiertos' | 'felices' | 'cerrados'
  lengua: boolean
}

const quieto = (b: number, m = 0): Miembro => ({ base: [b], medio: [m] })

const POSES: Record<Pose, Movimiento> = {
  hola: {
    brazoIzq: quieto(8, -6),
    brazoDer: { base: [-128, -112, -128], medio: [-30, 10, -30] },
    piernaIzq: quieto(3),
    piernaDer: quieto(-3),
    dur: 0.9,
    salto: 2,
    inclinar: [0, -2, 0],
    pesas: false,
    ojos: 'abiertos',
    lengua: false,
  },
  corre: {
    brazoIzq: { base: [-30, 35, -30], medio: [-80, -60, -80] },
    brazoDer: { base: [35, -30, 35], medio: [60, 80, 60] },
    piernaIzq: { base: [-22, 18, -22], medio: [40, 5, 40] },
    piernaDer: { base: [18, -22, 18], medio: [5, 40, 5] },
    dur: 0.6,
    salto: 7,
    inclinar: [4, 4],
    pesas: false,
    ojos: 'abiertos',
    lengua: true,
  },
  celebra: {
    brazoIzq: { base: [140, 155, 140], medio: [10, -10, 10] },
    brazoDer: { base: [-140, -155, -140], medio: [-10, 10, -10] },
    piernaIzq: { base: [6, 14, 6], medio: [0, 20, 0] },
    piernaDer: { base: [-6, -14, -6], medio: [0, -20, 0] },
    dur: 0.75,
    salto: 16,
    inclinar: [0, 0],
    pesas: false,
    ojos: 'felices',
    lengua: true,
  },
  pesa: {
    brazoIzq: { base: [95, 95, 95], medio: [80, 0, 80] },
    brazoDer: { base: [-95, -95, -95], medio: [-80, 0, -80] },
    piernaIzq: quieto(10, -4),
    piernaDer: quieto(-10, 4),
    dur: 1.6,
    salto: 2,
    inclinar: [0, 0],
    pesas: true,
    ojos: 'abiertos',
    lengua: false,
  },
  descansa: {
    brazoIzq: quieto(10, -20),
    brazoDer: quieto(-10, 20),
    piernaIzq: quieto(3),
    piernaDer: quieto(-3),
    dur: 3.6,
    salto: 2,
    inclinar: [-2, 2, -2],
    pesas: false,
    ojos: 'cerrados',
    lengua: false,
  },
}

/** Mano con pulgar: redondeada, del mismo pelo. `lado` -1 izq, 1 der. */
const mano = (x: number, y: number, lado: number) => `
  <ellipse cx="${x}" cy="${y}" rx="8.5" ry="10" fill="${PELO_LUZ}"/>
  <ellipse cx="${x - lado * 7}" cy="${y - 3}" rx="3.6" ry="5.5" fill="${PELO_LUZ}" transform="rotate(${lado * 25} ${x - lado * 7} ${y - 3})"/>
  <path d="M${x - 5} ${y + 6} v3 M${x} ${y + 7} v3 M${x + 5} ${y + 6} v3" stroke="${PELO_SOMBRA}" stroke-width="1.4" stroke-linecap="round"/>`

const pesa = (x: number, y: number) => `
  <rect x="${x - 20}" y="${y - 2.5}" width="40" height="5" rx="2.5" fill="#B9B9CC"/>
  <rect x="${x - 25}" y="${y - 11}" width="9" height="22" rx="3" fill="#2E2E42"/>
  <rect x="${x + 16}" y="${y - 11}" width="9" height="22" rx="3" fill="#2E2E42"/>`

const brazo = (x: number, lado: number, m: Miembro, dur: number, pesas: boolean, reloj: boolean) => {
  const y = 134
  return `
  <g transform="rotate(${m.base[0]} ${x} ${y})">
    ${m.base.length > 1 ? giro(m.base, x, y, dur) : ''}
    <rect x="${x - 9}" y="${y - 6}" width="18" height="40" rx="9" fill="url(#pelo)"/>
    <path d="M${x - 9} ${y + 2} q-4 10 0 22" stroke="${PELO_SOMBRA}" stroke-width="2" fill="none" opacity="0.5"/>
    <g transform="rotate(${m.medio[0]} ${x} ${y + 34})">
      ${m.medio.length > 1 ? giro(m.medio, x, y + 34, dur) : ''}
      <rect x="${x - 8}" y="${y + 30}" width="16" height="36" rx="8" fill="url(#pelo)"/>
      ${
        reloj
          ? `<rect x="${x - 9}" y="${y + 56}" width="18" height="8" rx="3" fill="#111"/><rect x="${x - 5}" y="${y + 55}" width="10" height="10" rx="3" fill="#2E2E42" stroke="#555" stroke-width="1"/>`
          : `<rect x="${x - 9}" y="${y + 56}" width="18" height="7" rx="3" fill="#FF2E63"/>`
      }
      ${mano(x, y + 72, lado)}
      ${pesas ? pesa(x, y + 72) : ''}
    </g>
  </g>`
}

const pierna = (x: number, m: Miembro, dur: number) => {
  const y = 226
  return `
  <g transform="rotate(${m.base[0]} ${x} ${y})">
    ${m.base.length > 1 ? giro(m.base, x, y, dur) : ''}
    <rect x="${x - 11}" y="${y - 4}" width="22" height="40" rx="10" fill="url(#pelo)"/>
    <g transform="rotate(${m.medio[0]} ${x} ${y + 34})">
      ${m.medio.length > 1 ? giro(m.medio, x, y + 34, dur) : ''}
      <rect x="${x - 9.5}" y="${y + 30}" width="19" height="34" rx="9" fill="url(#pelo)"/>
      <path d="M${x - 10} ${y + 52} q-4 6 0 10 M${x + 10} ${y + 52} q4 6 0 10" stroke="${PELO_LUZ}" stroke-width="3" fill="none" stroke-linecap="round"/>
      <rect x="${x - 10}" y="${y + 58}" width="20" height="7" rx="3" fill="#F5F5FA"/>
      <path d="M${x - 15} ${y + 78} q0 -15 14 -15 q18 0 20 15 z" fill="#F7F7FB"/>
      <path d="M${x - 15} ${y + 75} h34 v4 q-17 3 -34 0 z" fill="#FF2E63"/>
      <path d="M${x - 6} ${y + 68} l8 -2 M${x - 5} ${y + 72} l8 -2" stroke="#C9C9D6" stroke-width="1.3"/>
    </g>
  </g>`
}

/** Oreja larga, baja y ondulada, con rizos marcados. Cuelga casi hasta el pecho. */
const oreja = (lado: number, dur: number) => {
  const x = (v: number) => 100 + lado * v
  const rizo = (dx: number, dy: number) =>
    `<path d="M${x(dx)} ${dy} q${lado * 6} 5 0 10 q${-lado * 6} 5 0 10" stroke="${OREJA_LUZ}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`
  return `<g>
    ${giro([0, lado * 5, 0], x(34), 56, dur * 2.2)}
    <path fill="url(#oreja)" d="M${x(30)} 50 C${x(52)} 50 ${x(60)} 80 ${x(60)} 108
      C${x(62)} 124 ${x(58)} 140 ${x(52)} 150 C${x(49)} 157 ${x(44)} 152 ${x(42)} 158
      C${x(39)} 164 ${x(33)} 160 ${x(32)} 153 C${x(27)} 156 ${x(22)} 150 ${x(25)} 142
      C${x(20)} 120 ${x(22)} 84 ${x(30)} 50 Z"/>
    ${rizo(36, 78)}${rizo(48, 96)}${rizo(38, 116)}${rizo(50, 128)}
  </g>`
}

const ojo = (x: number, como: Movimiento['ojos']) => {
  if (como === 'felices') {
    return `<path d="M${x - 8} 74 q8 -10 16 0" stroke="${OSCURO}" stroke-width="3.6" fill="none" stroke-linecap="round"/>`
  }
  if (como === 'cerrados') {
    return `<path d="M${x - 8} 72 q8 7 16 0" stroke="${OSCURO}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`
  }
  return `<g>
    <ellipse cx="${x}" cy="72" rx="9.5" ry="10.5" fill="#FFFFFF"/>
    <ellipse cx="${x + 0.5}" cy="73" rx="8" ry="9" fill="#3A1F0C"/>
    <ellipse cx="${x + 0.5}" cy="74" rx="5.4" ry="6.2" fill="${OSCURO}"/>
    <circle cx="${x + 3}" cy="69" r="3.2" fill="#fff"/>
    <circle cx="${x - 2.4}" cy="77" r="1.6" fill="#fff" opacity="0.85"/>
    <rect x="${x - 10}" y="61" width="20" height="0" fill="${PELO}">
      <animate attributeName="height" dur="4.2s" repeatCount="indefinite" values="0;0;22;0" keyTimes="0;0.93;0.965;1"/>
    </rect>
  </g>`
}

export const svgMascota = (pose: Pose): string => {
  const m = POSES[pose]
  const arriba = Math.abs(m.brazoDer.base[0]) > 90
  const brazos = brazo(64, -1, m.brazoIzq, m.dur, m.pesas, true) + brazo(136, 1, m.brazoDer, m.dur, m.pesas, false)
  const velocidad =
    pose === 'corre'
      ? [0, 1, 2]
          .map(
            (
              i,
            ) => `<rect x="4" y="${150 + i * 26}" width="${38 - i * 9}" height="4" rx="2" fill="${ROPA[i % 2]}" opacity="0.75">
               <animate attributeName="x" dur="0.5s" begin="${i * 0.12}s" repeatCount="indefinite" values="16;0;16"/>
               <animate attributeName="opacity" dur="0.5s" begin="${i * 0.12}s" repeatCount="indefinite" values="0.2;0.8;0.2"/>
             </rect>`,
          )
          .join('')
      : ''
  const confeti =
    pose === 'celebra'
      ? ['#FF8A00', '#FF2E63', '#2EE6A6', '#7C5CFF', '#FFC94D', '#2EC7E6', '#FF8A00', '#2EE6A6']
          .map((color, i) => {
            const x = 12 + i * 24
            return `<rect x="${x}" y="-12" width="7" height="12" rx="2" fill="${color}">
              <animateTransform attributeName="transform" type="translate" dur="${1.5 + (i % 3) * 0.35}s"
                repeatCount="indefinite" begin="${i * 0.18}s" values="0 0;${i % 2 ? 14 : -14} 330"/>
            </rect>`
          })
          .join('')
      : ''
  const zzz =
    pose === 'descansa'
      ? `<text x="150" y="40" font-size="18" font-weight="bold" fill="#7C5CFF" font-family="sans-serif">z
           <animate attributeName="y" dur="2.4s" repeatCount="indefinite" values="44;20"/>
           <animate attributeName="opacity" dur="2.4s" repeatCount="indefinite" values="0;1;0"/>
         </text>
         <text x="166" y="30" font-size="13" font-weight="bold" fill="#2EC7E6" font-family="sans-serif">z
           <animate attributeName="y" dur="2.4s" begin="1.2s" repeatCount="indefinite" values="34;10"/>
           <animate attributeName="opacity" dur="2.4s" begin="1.2s" repeatCount="indefinite" values="0;1;0"/>
         </text>`
      : ''
  const toalla =
    pose === 'descansa'
      ? `<path d="M70 124 q30 16 60 0 l-5 36 q-5 6 -9 0 l2 -24 q-16 6 -32 0 l2 24 q-5 6 -9 0 z" fill="#2EE6A6"/>
         <path d="M78 128 q22 10 44 0" stroke="#1FB884" stroke-width="2" fill="none"/>`
      : ''
  const sudor =
    pose === 'corre' || pose === 'pesa'
      ? `<path d="M146 52 q4 8 0 11 q-4 -3 0 -11 z" fill="#7FD7FF">
           <animate attributeName="opacity" dur="1.2s" repeatCount="indefinite" values="0;1;0"/>
           <animateTransform attributeName="transform" type="translate" dur="1.2s" repeatCount="indefinite" values="0 0;3 10"/>
         </path>`
      : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-22 -36 244 356">
  <defs>
    <linearGradient id="ropa" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${ROPA[0]}"/><stop offset="1" stop-color="${ROPA[1]}"/>
    </linearGradient>
    <radialGradient id="cabeza" cx="0.45" cy="0.35" r="0.75">
      <stop offset="0" stop-color="${PELO_LUZ}"/><stop offset="0.7" stop-color="${PELO}"/><stop offset="1" stop-color="${PELO_SOMBRA}"/>
    </radialGradient>
    <linearGradient id="pelo" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${PELO_SOMBRA}"/><stop offset="0.45" stop-color="${PELO_LUZ}"/><stop offset="1" stop-color="${PELO}"/>
    </linearGradient>
    <linearGradient id="oreja" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${OREJA}"/><stop offset="0.6" stop-color="${OREJA_LUZ}"/><stop offset="1" stop-color="${OREJA}"/>
    </linearGradient>
    <radialGradient id="brillo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#FF8A00" stop-opacity="0.35"/><stop offset="1" stop-color="#FF8A00" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <ellipse cx="100" cy="170" rx="96" ry="150" fill="url(#brillo)">
    <animate attributeName="opacity" dur="2.8s" repeatCount="indefinite" values="0.6;1;0.6"/>
  </ellipse>
  ${confeti}${zzz}
  <ellipse cx="100" cy="310" rx="50" ry="6" fill="#000" opacity="0.4">
    <animate attributeName="rx" dur="${m.dur}s" repeatCount="indefinite" values="50;${50 - m.salto};50"/>
  </ellipse>
  ${velocidad}
  <g>
    <animateTransform attributeName="transform" type="translate" dur="${m.dur}s" repeatCount="indefinite"
      values="0 0;0 ${-m.salto};0 0"/>
    <g transform="rotate(${m.inclinar[0]} 100 300)">
     <g transform="translate(0 16)">
      <g transform="translate(100 118) scale(0.8) translate(-100 -118)">
      ${m.inclinar.length > 2 ? giro(m.inclinar, 100, 300, m.dur * 2) : ''}
      <path d="M126 206 q22 -6 22 -30 q2 -6 -4 -4 q-2 18 -20 26 z" fill="${PELO}">
        ${giro([-14, 16, -14], 126, 206, 0.45)}
      </path>
      ${pierna(86, m.piernaIzq, m.dur)}
      ${pierna(114, m.piernaDer, m.dur)}
      <path d="M70 196 h60 l4 34 q-16 6 -30 -2 h-8 q-14 8 -30 2 z" fill="${SHORT}"/>
      <path d="M72 200 h56" stroke="#FF2E63" stroke-width="3"/>
      <path d="M128 202 l3 26" stroke="#FF8A00" stroke-width="2.5"/>
      <g>
        <animateTransform attributeName="transform" type="scale" additive="sum" dur="2.6s" repeatCount="indefinite"
          values="1 1;1.012 1.02;1 1"/>
        <path d="M68 128 q32 -14 64 0 q8 4 6 18 l-6 54 q-26 8 -58 0 l-6 -54 q-2 -14 0 -18 z" fill="url(#ropa)"/>
        <path d="M84 124 q16 14 32 0" stroke="#FFD2DE" stroke-width="3" fill="none"/>
        <path d="M106 146 l-13 21 h10 l-6 17 l15 -22 h-10 z" fill="#fff" opacity="0.95"/>
        <path d="M78 140 q-3 26 2 52 M122 140 q3 26 -2 52" stroke="#FFFFFF" stroke-width="1.5" fill="none" opacity="0.25"/>
      </g>
      ${toalla}
      ${arriba ? '' : brazos}
      </g>
      <g transform="translate(100 110) scale(1.42) translate(-100 -110)">
        ${pose === 'descansa' ? giro([0, 4, 0], 100, 110, m.dur) : ''}
        <rect x="88" y="100" width="24" height="26" rx="10" fill="${PELO}"/>
        <path d="M88 118 q12 10 24 0 l0 8 q-12 6 -24 0 z" fill="${PELO_LUZ}"/>
        ${oreja(-1, m.dur)}${oreja(1, m.dur)}
        <path d="M60 64 C58 32 80 14 100 14 C120 14 142 32 140 64 C140 88 128 104 100 106 C72 104 60 88 60 64 Z" fill="url(#cabeza)"/>
        <circle cx="90" cy="18" r="9" fill="${PELO_LUZ}"/><circle cx="101" cy="13" r="10" fill="${PELO_LUZ}"/>
        <circle cx="112" cy="18" r="9" fill="${PELO_LUZ}"/>
        <path d="M95 10 q6 -8 12 -2" stroke="${PELO_SOMBRA}" stroke-width="2" fill="none" stroke-linecap="round"/>
        <path d="M84 18 q6 -8 14 -4 M100 14 q8 -8 16 0" stroke="${PELO_SOMBRA}" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.6"/>
        <path d="M61 46 q39 -20 78 0 l-1 9 q-38 -17 -76 0 z" fill="#FF2E63"/>
        <path d="M66 44 q34 -14 68 0" stroke="#FF8AA6" stroke-width="1.5" fill="none"/>
        <path d="M76 60 q8 -5 15 -1 M109 59 q7 -4 15 1" stroke="${PELO_SOMBRA}" stroke-width="3" fill="none" stroke-linecap="round"/>
        ${ojo(84, m.ojos)}${ojo(116, m.ojos)}
        <ellipse cx="74" cy="88" rx="7" ry="4.5" fill="#FF6B8A" opacity="0.55"/>
        <ellipse cx="126" cy="88" rx="7" ry="4.5" fill="#FF6B8A" opacity="0.55"/>
        <path d="M78 84 q0 -8 10 -8 h24 q10 0 10 8 v6 q0 16 -22 16 q-22 0 -22 -16 z" fill="${HOCICO}"/>
        <path d="M100 80 v10" stroke="${PELO_SOMBRA}" stroke-width="1.5" opacity="0.4"/>
        <path d="M91 80 q9 -6 18 0 q-1 8 -9 9 q-8 -1 -9 -9 z" fill="${OSCURO}"/>
        <ellipse cx="96.5" cy="80.5" rx="3" ry="1.7" fill="#fff" opacity="0.55"/>
        <circle cx="86" cy="92" r="1" fill="${PELO_SOMBRA}"/><circle cx="83" cy="88" r="1" fill="${PELO_SOMBRA}"/>
        <circle cx="114" cy="92" r="1" fill="${PELO_SOMBRA}"/><circle cx="117" cy="88" r="1" fill="${PELO_SOMBRA}"/>
        <path d="M86 93 q14 4 28 0 q-2 13 -14 13 q-12 0 -14 -13 z" fill="#5A1A1A"/>
        <path d="M86 93 q14 4 28 0" stroke="${OSCURO}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
        <g>
          ${m.lengua ? '<animateTransform attributeName="transform" type="translate" dur="0.35s" repeatCount="indefinite" values="0 0;0 2;0 0"/>' : '<animateTransform attributeName="transform" type="translate" dur="2.4s" repeatCount="indefinite" values="0 0;0 1;0 0"/>'}
          <path d="M92 100 q8 -4 16 0 v8 q0 9 -8 9 q-8 0 -8 -9 z" fill="#FF6B8A" stroke="#E04A6E" stroke-width="1.2"/>
          <path d="M100 101 v9" stroke="#E04A6E" stroke-width="1.4" stroke-linecap="round"/>
          <ellipse cx="96" cy="108" rx="1.6" ry="3" fill="#fff" opacity="0.35"/>
        </g>
        ${sudor}
      </g>
      ${arriba ? `<g transform="translate(100 118) scale(0.8) translate(-100 -118)">${brazos}</g>` : ''}
     </g>
    </g>
  </g>
</svg>`
}

const FRASE: Record<Pose, string> = {
  hola: `${NOMBRE_MASCOTA} saluda`,
  corre: `${NOMBRE_MASCOTA} corre`,
  celebra: `${NOMBRE_MASCOTA} celebra`,
  pesa: `${NOMBRE_MASCOTA} levanta pesas`,
  descansa: `${NOMBRE_MASCOTA} descansa`,
}

interface Props {
  pose?: Pose
  tam?: number
  /** Lo que dice, en un globo al lado. */
  dice?: string
}

export const Mascota: React.FC<Props> = ({ pose = 'hola', tam = 120, dice }) => {
  const c = useColores()
  const uri = useMemo(() => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMascota(pose))}`, [pose])
  const figura = (
    <Image
      source={{ uri }}
      accessibilityLabel={FRASE[pose]}
      style={{ width: tam, height: (tam * 356) / 244 }}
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
