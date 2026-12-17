/* Chadacami, la mascota: un cachorro cocker spaniel de caricatura. Cabeza grande y redonda, orejas largas y
   onduladas, hocico corto, lengua afuera y cola que no para. Poco humano a propósito: sin ropa, solo su banda
   deportiva y un collar con medalla. Cada pose es una acción animada (SMIL), con estiramiento y aplastamiento
   como en los dibujos animados. Pesa pocos KB y no descarga nada. */
import React, { useMemo } from 'react'

import { Image, View } from 'react-native'

import { RADIO, useColores } from '@tema'

import { Texto } from './Texto'

export type Pose = 'hola' | 'corre' | 'celebra' | 'pesa' | 'descansa'
export const NOMBRE_MASCOTA = 'Chadacami'

const ANCHO = 240
const ALTO = 280

const PELO = '#E3A04B'
const PELO_LUZ = '#F6C67A'
const OREJA = '#A65A22'
const OREJA_LUZ = '#C9783A'
const CLARO = '#FBE3B8'
const OSCURO = '#2A160B'
const ROSA = '#FF6B8A'
/* Chadacami es niño: banda deportiva azul con raya blanca, cachetes apenas marcados y cejas con carácter. */
const BANDA = '#2F7BFF'
const RAYA = '#FFFFFF'
const MEJILLA = '#FF9A5A'

/** Gira alrededor de (0,0) del grupo, en bucle y con curva suave. */
const giro = (valores: number[], dur: number, empieza = 0) =>
  valores.length < 2
    ? ''
    : `<animateTransform attributeName="transform" type="rotate" additive="sum" dur="${dur}s" begin="${empieza}s"
        repeatCount="indefinite" calcMode="spline" keySplines="${valores
          .slice(1)
          .map(() => '0.45 0 0.55 1')
          .join(';')}" values="${valores.join(';')}"/>`

const mover = (valores: string[], dur: number, tipo: 'translate' | 'scale' = 'translate') =>
  valores.length < 2
    ? ''
    : `<animateTransform attributeName="transform" type="${tipo}" additive="sum" dur="${dur}s" repeatCount="indefinite"
        calcMode="spline" keySplines="${valores
          .slice(1)
          .map(() => '0.45 0 0.55 1')
          .join(';')}" values="${valores.join(';')}"/>`

/** Brazo o pata: cuelga hacia abajo desde (x,y); 0° = abajo, positivo = hacia la izquierda de la pantalla. */
const pata = (x: number, y: number, largo: number, grueso: number, angulos: number[], dur: number, extra = '') =>
  `<g transform="translate(${x} ${y}) rotate(${angulos[0]})"><g>${giro(
    angulos.map((a) => a - angulos[0]),
    dur,
  )}
    <rect x="${-grueso / 2}" y="-4" width="${grueso}" height="${largo + 4}" rx="${grueso / 2}" fill="${PELO}"/>
    <ellipse cx="0" cy="${largo}" rx="${grueso * 0.68}" ry="${grueso * 0.58}" fill="${PELO_LUZ}"/>
    <path d="M${-grueso * 0.3} ${largo + 3} v3 M0 ${largo + 4} v3 M${grueso * 0.3} ${largo + 3} v3" stroke="${OREJA}" stroke-width="1.4" stroke-linecap="round"/>
    ${extra}
  </g></g>`

const oreja = (lado: 1 | -1, angulos: number[], dur: number) =>
  `<g transform="translate(${120 + lado * 50} 92)"><g>${giro(angulos, dur)}<g transform="scale(1 0.84)">
    <path d="M0 0 C${lado * 26} 6 ${lado * 30} 40 ${lado * 24} 70 C${lado * 30} 82 ${lado * 20} 98 ${lado * 6} 96
      C${lado * -6} 100 ${lado * -14} 88 ${lado * -10} 74 C${lado * -16} 50 ${lado * -14} 18 0 0 Z" fill="${OREJA}"/>
    <path d="M${lado * 6} 30 q${lado * 6} 8 0 16 q${lado * -6} 8 0 16 M${lado * 14} 52 q${lado * 6} 8 0 16"
      stroke="${OREJA_LUZ}" stroke-width="3" fill="none" stroke-linecap="round"/>
  </g></g></g>`

type Ojos = 'abiertos' | 'felices' | 'cerrados' | 'fuerza'

const ojos = (tipo: Ojos) => {
  if (tipo === 'felices')
    return `<path d="M88 114 q10 -12 20 0 M132 114 q10 -12 20 0" stroke="${OSCURO}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`
  if (tipo === 'cerrados')
    return `<path d="M88 112 q10 8 20 0 M132 112 q10 8 20 0" stroke="${OSCURO}" stroke-width="4" fill="none" stroke-linecap="round"/>`
  if (tipo === 'fuerza')
    return `<path d="M88 104 l18 8 l-18 8 M152 104 l-18 8 l18 8" stroke="${OSCURO}" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
  const ojo = (x: number) => `<g>
      <ellipse cx="${x}" cy="112" rx="13" ry="14" fill="#fff"/>
      <ellipse cx="${x + 1}" cy="114" rx="10" ry="11" fill="${OSCURO}">
        <animate attributeName="ry" dur="4s" repeatCount="indefinite" values="11;11;1;11" keyTimes="0;0.92;0.96;1"/>
      </ellipse>
      <circle cx="${x + 5}" cy="108" r="4" fill="#fff"/>
      <circle cx="${x - 3}" cy="119" r="2" fill="#fff" opacity="0.8"/>
    </g>`
  return ojo(98) + ojo(142)
}

const cejas = (o: Ojos) =>
  o === 'fuerza'
    ? `<path d="M86 96 l20 8 M154 96 l-20 8" stroke="${OREJA}" stroke-width="5.5" stroke-linecap="round"/>`
    : `<path d="M87 ${o === 'abiertos' ? 93 : 99} q10 -6 21 -2 M132 ${o === 'abiertos' ? 91 : 97} q11 -4 21 2" stroke="${OREJA}" stroke-width="5.5" fill="none" stroke-linecap="round"/>`

const cara = (o: Ojos, lenguaRapida: boolean) => `
  ${ojos(o)}
  ${cejas(o)}
  <ellipse cx="80" cy="136" rx="8" ry="5" fill="${MEJILLA}" opacity="0.25"/>
  <ellipse cx="160" cy="136" rx="8" ry="5" fill="${MEJILLA}" opacity="0.25"/>
  <ellipse cx="120" cy="140" rx="30" ry="22" fill="${CLARO}"/>
  <path d="M110 126 q10 -6 20 0 q-2 9 -10 10 q-8 -1 -10 -10 z" fill="${OSCURO}"/>
  <ellipse cx="116" cy="126" rx="3.5" ry="2" fill="#fff" opacity="0.6"/>
  <path d="M104 142 q16 6 32 0 q-3 16 -16 16 q-13 0 -16 -16 z" fill="#6B1F24"/>
  <g>${mover(lenguaRapida ? ['0 0', '1 3', '-1 1', '0 0'] : ['0 0', '0 2', '0 0'], lenguaRapida ? 0.3 : 1.6)}
    <path d="M111 150 q9 -4 18 0 v10 q0 11 -9 11 q-9 0 -9 -11 z" fill="${ROSA}" stroke="#E04A6E" stroke-width="1.4"/>
    <path d="M120 152 v11" stroke="#E04A6E" stroke-width="1.6" stroke-linecap="round"/>
  </g>`

interface Accion {
  /** Movimiento de todo el cuerpo: [desplazamiento, estiramiento] en bucle. */
  saltos: string[]
  estira: string[]
  dur: number
  inclinar: number[]
  brazoIzq: number[]
  brazoDer: number[]
  piernaIzq: number[]
  piernaDer: number[]
  orejas: number[]
  cola: number[]
  cabeza: number[]
  ojos: Ojos
  lenguaRapida: boolean
  sentado?: boolean
}

const ACCIONES: Record<Pose, Accion> = {
  /* Saluda con la pata, ladea la cabeza y mueve la cola feliz. */
  hola: {
    saltos: ['0 0', '0 -4', '0 0'],
    estira: ['1 1', '0.98 1.03', '1 1'],
    dur: 1,
    inclinar: [0],
    brazoIzq: [12],
    brazoDer: [-150, -120, -150],
    piernaIzq: [6],
    piernaDer: [-6],
    orejas: [0, 4, 0],
    cola: [-20, 25, -20],
    cabeza: [0, 6, 0, -4, 0],
    ojos: 'abiertos',
    lenguaRapida: false,
  },
  /* Trota en el sitio: patas que se cruzan, brazos que bracean, orejas al viento y polvo en el piso. */
  corre: {
    saltos: ['0 0', '0 -9', '0 0', '0 -9', '0 0'],
    estira: ['1.03 0.97', '0.97 1.04', '1.03 0.97', '0.97 1.04', '1.03 0.97'],
    dur: 0.56,
    inclinar: [6],
    brazoIzq: [-45, 45, -45],
    brazoDer: [45, -45, 45],
    piernaIzq: [35, -35, 35],
    piernaDer: [-35, 35, -35],
    orejas: [-10, 12, -10],
    cola: [-30, 30, -30],
    cabeza: [0, 3, 0],
    ojos: 'felices',
    lenguaRapida: true,
  },
  /* Salta de alegría con los brazos arriba; al caer se aplasta como un dibujo animado. */
  celebra: {
    saltos: ['0 0', '0 -38', '0 -38', '0 0', '0 0'],
    estira: ['1.12 0.86', '0.92 1.1', '1 1', '1.14 0.84', '1 1'],
    dur: 0.9,
    inclinar: [0],
    brazoIzq: [120, 150, 120],
    brazoDer: [-120, -150, -120],
    piernaIzq: [10, 30, 10],
    piernaDer: [-10, -30, -10],
    orejas: [10, -25, 10],
    cola: [-35, 35, -35],
    cabeza: [0],
    ojos: 'felices',
    lenguaRapida: true,
  },
  /* Sentadilla con mancuernas: baja, sube y levanta los brazos de lado. Cara de esfuerzo. */
  pesa: {
    saltos: ['0 0', '0 12', '0 0'],
    estira: ['1 1', '1.06 0.92', '1 1'],
    dur: 1.6,
    inclinar: [0],
    brazoIzq: [20, 95, 20],
    brazoDer: [-20, -95, -20],
    piernaIzq: [4, 26, 4],
    piernaDer: [-4, -26, -4],
    orejas: [0, 8, 0],
    cola: [-10, 10, -10],
    cabeza: [0],
    ojos: 'fuerza',
    lenguaRapida: false,
  },
  /* Sentado, con la toalla, respirando lento y soñando. */
  descansa: {
    saltos: ['0 0'],
    estira: ['1 1', '1.03 0.98', '1 1'],
    dur: 3,
    inclinar: [0],
    brazoIzq: [30],
    brazoDer: [-30],
    piernaIzq: [70],
    piernaDer: [-70],
    orejas: [0, 3, 0],
    cola: [-6, 6, -6],
    cabeza: [8, 12, 8],
    ojos: 'cerrados',
    lenguaRapida: false,
    sentado: true,
  },
}

const mancuerna = (largo: number) =>
  `<g transform="translate(0 ${largo + 2})"><rect x="-14" y="-2.5" width="28" height="5" rx="2.5" fill="#9AA3B5"/>
    <rect x="-18" y="-8" width="8" height="16" rx="3" fill="#2B2D3A"/><rect x="10" y="-8" width="8" height="16" rx="3" fill="#2B2D3A"/></g>`

const extras = (pose: Pose) => {
  if (pose === 'corre')
    return `<g stroke-linecap="round" stroke-width="5">
        <path d="M18 170 h34" stroke="${BANDA}"><animate attributeName="opacity" dur="0.56s" repeatCount="indefinite" values="1;0.2;1"/></path>
        <path d="M8 194 h40" stroke="#FF8A00"><animate attributeName="opacity" dur="0.56s" begin="0.15s" repeatCount="indefinite" values="1;0.2;1"/></path>
        <path d="M22 218 h26" stroke="#2EC7E6"><animate attributeName="opacity" dur="0.56s" begin="0.3s" repeatCount="indefinite" values="1;0.2;1"/></path>
      </g>
      ${[0, 1]
        .map(
          (i) => `<circle cx="${92 - i * 18}" cy="262" r="6" fill="#ffffff" opacity="0">
        <animate attributeName="opacity" dur="0.56s" begin="${i * 0.28}s" repeatCount="indefinite" values="0.5;0"/>
        <animate attributeName="r" dur="0.56s" begin="${i * 0.28}s" repeatCount="indefinite" values="3;10"/>
        <animate attributeName="cx" dur="0.56s" begin="${i * 0.28}s" repeatCount="indefinite" values="${100 - i * 10};${70 - i * 10}"/>
      </circle>`,
        )
        .join('')}`
  if (pose === 'celebra')
    return (
      ['#FF2E63', '#FFC94D', '#2EE6A6', '#7C5CFF', '#2EC7E6', '#FF8A00', '#FFC94D', '#FF2E63']
        .map((color, i) => {
          const x = 20 + i * 28
          return `<rect x="${x}" y="-10" width="7" height="12" rx="2" fill="${color}">
          <animate attributeName="y" dur="${1.4 + (i % 3) * 0.3}s" begin="${i * 0.17}s" repeatCount="indefinite" values="-10;250"/>
          <animateTransform attributeName="transform" type="rotate" dur="0.8s" repeatCount="indefinite" values="0 ${x} 100;360 ${x} 100"/>
        </rect>`
        })
        .join('') +
      `<path d="M30 70 l4 10 l10 2 l-8 6 l2 10 l-8 -5 l-8 5 l2 -10 l-8 -6 l10 -2 z" fill="#FFC94D">
        <animateTransform attributeName="transform" type="scale" additive="sum" dur="0.9s" repeatCount="indefinite" values="1;0.6;1"/></path>`
    )
  if (pose === 'pesa')
    return `<path d="M178 70 q6 10 0 14 q-6 -4 0 -14 z" fill="#7FD8F5"><animate attributeName="opacity" dur="1.6s" repeatCount="indefinite" values="0;1;0"/>
        <animateTransform attributeName="transform" type="translate" dur="1.6s" repeatCount="indefinite" values="0 0;4 18"/></path>`
  if (pose === 'descansa')
    return `<g font-family="Arial, sans-serif" font-weight="bold" fill="#7C5CFF">
        ${[0, 1, 2]
          .map(
            (i) => `<text x="${170 + i * 14}" y="${70 - i * 16}" font-size="${16 + i * 6}" opacity="0">z
          <animate attributeName="opacity" dur="3s" begin="${i}s" repeatCount="indefinite" values="0;1;0"/>
          <animateTransform attributeName="transform" type="translate" dur="3s" begin="${i}s" repeatCount="indefinite" values="0 0;8 -14"/></text>`,
          )
          .join('')}
      </g>`
  return ''
}

export const svgMascota = (pose: Pose, ritmo = 1): string => {
  const a = { ...ACCIONES[pose], dur: ACCIONES[pose].dur / Math.min(2.5, Math.max(0.4, ritmo)) }
  const sentado = a.sentado ? 16 : 0
  const brazo = (x: number, angulos: number[]) =>
    pata(x, 184 + sentado, 30, 17, angulos, a.dur, pose === 'pesa' ? mancuerna(30) : '')
  const piso = 258
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ANCHO} ${ALTO}">
  <defs>
    <radialGradient id="cuerpo" cx="0.4" cy="0.3" r="0.8"><stop offset="0" stop-color="${PELO_LUZ}"/><stop offset="1" stop-color="${PELO}"/></radialGradient>
    <radialGradient id="aura" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#FF8A00" stop-opacity="0.35"/><stop offset="1" stop-color="#FF8A00" stop-opacity="0"/></radialGradient>
  </defs>
  <circle cx="120" cy="150" r="118" fill="url(#aura)"/>
  <ellipse cx="120" cy="${piso + 6}" rx="48" ry="7" fill="#000" opacity="0.28">
    ${a.saltos.length > 1 ? `<animate attributeName="rx" dur="${a.dur}s" repeatCount="indefinite" values="${a.saltos.map((v) => 48 + Number(v.split(' ')[1]) * 0.5).join(';')}"/>` : ''}
  </ellipse>
  ${extras(pose)}
  <g>${mover(a.saltos, a.dur)}
   <g transform="translate(120 ${piso})"><g>${mover(a.estira, a.dur, 'scale')}<g transform="translate(-120 ${-piso}) rotate(${a.inclinar[0]} 120 ${piso})">
    <g transform="translate(150 ${222 + sentado})"><g>${giro(a.cola, a.dur * 0.5)}
      <path d="M0 0 C20 -6 30 -26 24 -44 C34 -36 36 -12 18 4 Z" fill="${PELO}"/>
      <path d="M22 -42 c8 4 8 12 2 14" stroke="${PELO_LUZ}" stroke-width="4" fill="none" stroke-linecap="round"/>
    </g></g>
    ${pata(104, 236 + sentado * 0.4, 18, 20, a.piernaIzq, a.dur)}
    ${pata(136, 236 + sentado * 0.4, 18, 20, a.piernaDer, a.dur)}
    <ellipse cx="120" cy="${208 + sentado}" rx="38" ry="${40 - sentado * 0.4}" fill="url(#cuerpo)"/>
    <ellipse cx="120" cy="${218 + sentado}" rx="22" ry="${24 - sentado * 0.3}" fill="${CLARO}"/>
    ${pose === 'descansa' ? `<path d="M84 ${178 + sentado} q36 22 72 0 v16 q-36 18 -72 0 z" fill="#2EE6A6"/>` : ''}
    <path d="M90 ${172 + sentado} q30 14 60 0" stroke="#2EC7E6" stroke-width="7" fill="none" stroke-linecap="round"/>
    <circle cx="120" cy="${184 + sentado}" r="8" fill="#FFC94D" stroke="#E0A02A" stroke-width="2"/>
    <path d="M121 ${178 + sentado} l-4 7 h4 l-2 6 l6 -8 h-4 l2 -5 z" fill="#fff"/>
    <g transform="translate(120 ${170 + sentado})"><g>${giro(a.cabeza, a.dur * (pose === 'hola' ? 2 : 1))}<g transform="translate(-120 -170)">
      ${oreja(-1, a.orejas, a.dur)}
      ${oreja(
        1,
        a.orejas.map((x) => -x),
        a.dur,
      )}
      <ellipse cx="120" cy="112" rx="64" ry="58" fill="url(#cuerpo)"/>
      <path d="M62 92 q58 -42 116 0" stroke="${BANDA}" stroke-width="12" fill="none" stroke-linecap="round"/>
      <path d="M64 89 q56 -39 112 0" stroke="${RAYA}" stroke-width="3" fill="none" stroke-linecap="round" opacity="0.9"/>
      ${cara(a.ojos, a.lenguaRapida)}
    </g></g></g>
    ${brazo(86, a.brazoIzq)}
    ${brazo(154, a.brazoDer)}
   </g></g></g>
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
  /** Velocidad de la animación: 1 = normal. En la cinta sigue los km/h reales. */
  ritmo?: number
}

/* La persona puede callarla en Perfil: la raíz lo fija en cada render. */
let callada = false
export const callarMascota = (si: boolean) => {
  callada = si
}

export const Mascota: React.FC<Props> = ({ pose = 'hola', tam = 120, dice, ritmo = 1 }) => {
  const c = useColores()
  /* Pasos de 0,25 para no rehacer el dibujo con cada décima de km/h. */
  const paso = Math.round(ritmo * 4) / 4
  const uri = useMemo(
    () => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMascota(pose, paso))}`,
    [pose, paso],
  )
  if (callada && !dice) return null
  const figura = callada ? null : (
    <Image
      source={{ uri }}
      accessibilityLabel={FRASE[pose]}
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
