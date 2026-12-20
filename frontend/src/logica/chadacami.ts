/* El dibujo de Chadacami, la mascota: un cachorro grande y deportista, macho. A medio camino entre el primero
   (tierno, redondo, de ojos enormes) y el segundo (con ropa y carácter): cabeza grande y redonda, ojos grandes con
   dos brillos, hocico corto, cachetes rosados, orejas largas y contorno marrón suave en vez de negro.
   La ropa y la banda toman los colores que la persona eligió. Cada pose es una acción animada (SMIL); si pidió
   menos movimiento, queda quieta en su mejor cuadro. Pesa pocos KB y no descarga nada. */

export const POSES = [
  'hola',
  'corre',
  'celebra',
  'pesa',
  'descansa',
  'come',
  'piensa',
  'anima',
  'agua',
  'triste',
  'sale',
] as const
export type Pose = (typeof POSES)[number]

export interface Ropa {
  tela: string
  sombra: string
  banda: string
}
export const ROPA: Ropa = { tela: '#A6F43C', sombra: '#5E9A14', banda: '#2EC7E6' }

export const ANCHO = 240
export const ALTO = 280

const PELO = '#E3A04B'
const PELO_LUZ = '#F8CC85'
const CHOCO = '#A45D2B'
const CHOCO_LUZ = '#C27B45'
const CREMA = '#FEEED2'
const LINEA = '#54301A'
const OJO = '#2A160B'
const SHORT = '#2A2F3A'
const ZAPA = '#FFFFFF'
const ROSA = '#FF7D98'
const BOCA = '#7A2A2E'
const CACHETE = '#FF8FA0'

/* Contorno fino y marrón: define sin endurecer. */
const T = (grueso = 2.6) => `stroke="${LINEA}" stroke-width="${grueso}" stroke-linejoin="round" stroke-linecap="round"`
const trazo = (grueso: number, color = LINEA) =>
  `stroke="${color}" stroke-width="${grueso}" fill="none" stroke-linecap="round" stroke-linejoin="round"`

const curva = (n: number) => Array.from({ length: n }, () => '0.45 0 0.55 1').join(';')
const SIEMPRE = 'repeatCount="indefinite"'

/** Gira alrededor de (0,0) del grupo, en bucle y con curva suave. */
const giro = (valores: number[], dur: number, empieza = 0) =>
  valores.length < 2
    ? ''
    : `<animateTransform attributeName="transform" type="rotate" additive="sum" dur="${dur}s" begin="${empieza}s" ${SIEMPRE} calcMode="spline" keySplines="${curva(valores.length - 1)}" values="${valores.join(';')}"/>`

const mover = (valores: string[], dur: number, tipo: 'translate' | 'scale' = 'translate', empieza = 0) =>
  valores.length < 2
    ? ''
    : `<animateTransform attributeName="transform" type="${tipo}" additive="sum" dur="${dur}s" begin="${empieza}s" ${SIEMPRE} calcMode="spline" keySplines="${curva(valores.length - 1)}" values="${valores.join(';')}"/>`

/** Miembro que cuelga desde (x,y); 0° = abajo, positivo = hacia la izquierda de la pantalla. */
const miembro = (x: number, y: number, angulos: number[], dur: number, dibujo: string, empieza = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${angulos[0]})"><g>${giro(
    angulos.map((a) => a - angulos[0]),
    dur,
    empieza,
  )}${dibujo}</g></g>`

const LARGO = 30
const brazo = (objeto: string) => `
  <rect x="-8" y="-6" width="16" height="${LARGO + 6}" rx="8" fill="${PELO}" ${T()}/>
  ${objeto}
  <ellipse cx="0" cy="${LARGO}" rx="11" ry="10" fill="${PELO_LUZ}" ${T()}/>
  <path d="M-3.5 ${LARGO + 5} v3 M3.5 ${LARGO + 5} v3" ${trazo(1.8, CHOCO)}/>`

const pierna = (lado: 1 | -1, r: Ropa) => `
  <rect x="-9" y="-4" width="18" height="28" rx="9" fill="${PELO}" ${T()}/>
  <g transform="translate(${lado * 3} 28)">
    <path d="M${-13 * lado} 5 q0 -14 ${13 * lado} -14 q${14 * lado} 0 ${15 * lado} 14 z" fill="${ZAPA}" ${T()}/>
    <rect x="${lado === 1 ? -14 : -16}" y="4" width="30" height="7" rx="3.5" fill="${r.tela}" ${T(2.2)}/>
  </g>`

/** Orejas largas y suaves: lo que más lo vuelve cachorro. */
const oreja = (lado: 1 | -1, angulos: number[], dur: number) =>
  `<g transform="translate(${120 + lado * 49} 70)"><g>${giro(angulos, dur)}
    <path d="M${-lado * 4} -8 C${lado * 20} -10 ${lado * 27} 22 ${lado * 23} 50 C${lado * 21} 68 ${lado * 2} 72 ${-lado * 5} 56 C${-lado * 12} 38 ${-lado * 10} 10 ${-lado * 4} -8 Z" fill="${CHOCO}" ${T()}/>
    <path d="M${lado * 8} 16 q${lado * 7} 16 ${lado * 3} 32" ${trazo(4, CHOCO_LUZ)}/>
  </g></g>`

const suela = (lado: 1 | -1, r: Ropa) => `<g transform="translate(${120 + lado * 22} 248) rotate(${lado * 18})">
    <ellipse cx="0" cy="0" rx="12" ry="14" fill="${ZAPA}" ${T()}/>
    <ellipse cx="0" cy="1" rx="7" ry="9" fill="${r.tela}" ${T(1.8)}/>
  </g>`

type Ojos = 'abiertos' | 'felices' | 'cerrados' | 'fuerza' | 'arriba' | 'tristes'
type Boca = 'sonrisa' | 'abierta' | 'esfuerzo' | 'mastica' | 'grita' | 'sorbe' | 'triste'

const ojos = (tipo: Ojos, dur: number) => {
  if (tipo === 'felices') return `<path d="M86 92 q11 -15 22 0 M132 92 q11 -15 22 0" ${trazo(4.4, OJO)}/>`
  if (tipo === 'cerrados') return `<path d="M86 90 q11 9 22 0 M132 90 q11 9 22 0" ${trazo(4, OJO)}/>`
  if (tipo === 'fuerza') return `<path d="M88 82 l17 8 l-17 8 M152 82 l-17 8 l17 8" ${trazo(4.4, OJO)}/>`
  const dy = tipo === 'arriba' ? -3 : tipo === 'tristes' ? 2 : 1
  const ojo = (x: number, mira: number) => `
      <ellipse cx="${x}" cy="90" rx="13" ry="15" fill="#fff" ${T(1.8)}/>
      <ellipse cx="${x + mira}" cy="${91 + dy}" rx="10" ry="12" fill="${OJO}">
        <animate attributeName="ry" dur="${Math.max(3.2, dur * 4)}s" ${SIEMPRE} values="12;12;1;12" keyTimes="0;0.92;0.96;1"/>
      </ellipse>
      <ellipse cx="${x + mira + 3.5}" cy="${86 + dy}" rx="4" ry="4.6" fill="#fff"/>
      <circle cx="${x + mira - 3.5}" cy="${96 + dy}" r="2.2" fill="#fff" opacity="0.85"/>`
  return ojo(97, 1) + ojo(143, -1)
}

const cejas = (o: Ojos) =>
  o === 'fuerza'
    ? `<path d="M87 72 l17 6 M153 72 l-17 6" ${trazo(4.4, CHOCO)}/>`
    : o === 'tristes'
      ? `<path d="M84 74 q9 -8 19 -9 M156 74 q-9 -8 -19 -9" ${trazo(4.4, CHOCO)}/>`
      : `<path d="M88 ${o === 'arriba' ? 66 : 70} q9 -5 18 -1 M134 ${o === 'arriba' ? 64 : 69} q9 -4 18 1" ${trazo(4.2, CHOCO)}/>`

const boca = (b: Boca, dur: number) => {
  if (b === 'sonrisa') return `<path d="M120 117 v4 M108 119 q6 8 12 2 q6 6 12 -2" ${trazo(2.8)}/>`
  if (b === 'triste') return `<path d="M120 117 v4 M109 128 q11 -10 22 0" ${trazo(2.8)}/>`
  if (b === 'sorbe') return `<ellipse cx="120" cy="124" rx="4.5" ry="4" fill="${BOCA}" ${T(2)}/>`
  if (b === 'esfuerzo')
    return `<rect x="107" y="119" width="26" height="8" rx="3" fill="#fff" ${T(2.2)}/><path d="M114 119 v8 M120 119 v8 M126 119 v8" ${trazo(1.4)}/>`
  if (b === 'mastica')
    return `<g>${mover(['0 0', '0 2', '0 0'], dur / 3)}<path d="M109 122 q5.5 6 11 0 q5.5 6 11 0" ${trazo(2.8)}/></g>`
  const alto = b === 'grita' ? 18 : 14
  return `<path d="M120 116 v3 M106 119 q14 5 28 0 q-1 ${alto} -14 ${alto} q-13 0 -14 -${alto} z" fill="${BOCA}" ${T(2.4)}/>
    <g>${mover(['0 0', '0 1.5', '0 0'], b === 'grita' ? dur / 2 : dur)}<path d="M113 ${119 + alto * 0.5} q7 -4 14 0 v3 q0 7 -7 7 q-7 0 -7 -7 z" fill="${ROSA}"/></g>`
}

const cabeza = (o: Ojos, b: Boca, orejas: number[], dur: number, r: Ropa) => `
  <path d="M120 36 C160 36 178 62 176 92 C174 122 150 140 120 140 C90 140 66 122 64 92 C62 62 80 36 120 36 Z" fill="url(#pelo)" ${T()}/>
  <path d="M112 37 q3 -13 10 -12 q-2 5 1 7 q5 -5 9 -2 q-5 2 -5 8 z" fill="${PELO_LUZ}" ${T(2.2)}/>
  <ellipse cx="144" cy="89" rx="20" ry="22" fill="${CHOCO_LUZ}" opacity="0.55"/>
  <path d="M69 68 Q120 34 171 68" ${trazo(10, r.banda)}/>
  <path d="M71 67 Q120 34 169 67" ${trazo(2.2, '#fff')} opacity="0.8"/>
  ${oreja(-1, orejas, dur)}
  ${oreja(
    1,
    orejas.map((x) => -x),
    dur,
  )}
  ${cejas(o)}
  <ellipse cx="120" cy="119" rx="27" ry="18" fill="${CREMA}"/>
  ${ojos(o, dur)}
  <ellipse cx="82" cy="112" rx="9" ry="5.5" fill="${CACHETE}" opacity="0.5"/>
  <ellipse cx="158" cy="112" rx="9" ry="5.5" fill="${CACHETE}" opacity="0.5"/>
  ${boca(b, dur)}
  <path d="M111 107 q9 -5 18 0 q1 8 -9 10 q-10 -2 -9 -10 z" fill="${OJO}"/>
  <ellipse cx="117" cy="107.5" rx="3" ry="1.7" fill="#fff" opacity="0.75"/>`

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
  enIzq?: string
  enDer?: string
}

const mancuerna = `<g transform="translate(0 32)"><rect x="-15" y="-2.5" width="30" height="5" rx="2.5" fill="#9AA3B5" ${T(1.6)}/>
    <rect x="-20" y="-8" width="8" height="16" rx="3" fill="#4A5060" ${T(1.6)}/><rect x="12" y="-8" width="8" height="16" rx="3" fill="#4A5060" ${T(1.6)}/></g>`

const manzana = `<g transform="translate(0 42) rotate(180)"><path d="M0 -8 c-6 -5 -14 -2 -14 6 c0 9 7 15 14 12 c7 3 14 -3 14 -12 c0 -8 -8 -11 -14 -6 z" fill="#FF5D6C" ${T(2.2)}/>
    <path d="M0 -8 q1 -6 4 -8" ${trazo(2.2)}/><path d="M3 -13 q8 -4 10 2 q-6 3 -10 -2 z" fill="#8BD450" ${T(1.6)}/>
    <ellipse cx="-6" cy="-1" rx="3" ry="4" fill="#fff" opacity="0.55"/></g>`

/** El brazo queda a 125°: el vaso se endereza para que el agua no se derrame. */
const A_VASO = 125
const vaso = (dur: number) => `<g transform="translate(0 ${LARGO}) rotate(${-A_VASO})">
    <path d="M2 -24 L-5 -46" ${trazo(3.4, '#FF7D98')}/>
    <path d="M-11 -26 h22 l-3 30 h-16 z" fill="#EAF8FF" fill-opacity="0.85" ${T(2)}/>
    <path d="M-9 -15 h18 l-2 17 h-14 z" fill="#54BEF5"><animateTransform attributeName="transform" type="translate" dur="${dur}s" ${SIEMPRE} values="0 0;0 2.5;0 0"/></path>
  </g>`

const accionDe = (pose: Pose): Accion => {
  const quieto = {
    saltos: ['0 0', '0 -2', '0 0'],
    estira: ['1 1', '1.01 0.99', '1 1'],
    inclinar: 0,
    piernaIzq: [4],
    piernaDer: [-4],
    orejas: [0, 4, 0],
  }
  switch (pose) {
    case 'corre':
      return {
        saltos: ['0 0', '0 -8', '0 0', '0 -8', '0 0'],
        estira: ['1.03 0.97', '0.97 1.04', '1.03 0.97', '0.97 1.04', '1.03 0.97'],
        dur: 0.56,
        inclinar: 5,
        brazoIzq: [44, -8, 44],
        brazoDer: [8, -44, 8],
        piernaIzq: [24, -22, 24],
        piernaDer: [-22, 24, -22],
        orejas: [-10, 14, -10],
        cola: [-30, 30, -30],
        cabeza: [0, 3, 0],
        ojos: 'felices',
        boca: 'abierta',
      }
    case 'celebra':
      return {
        saltos: ['0 0', '0 -30', '0 -30', '0 0', '0 0'],
        estira: ['1.1 0.88', '0.94 1.07', '1 1', '1.1 0.89', '1 1'],
        dur: 0.9,
        inclinar: 0,
        brazoIzq: [112, 128, 112],
        brazoDer: [-112, -128, -112],
        piernaIzq: [12, 30, 12],
        piernaDer: [-12, -30, -12],
        orejas: [12, -24, 12],
        cola: [-35, 35, -35],
        cabeza: [0],
        ojos: 'felices',
        boca: 'grita',
      }
    case 'pesa':
      return {
        saltos: ['0 0', '0 8', '0 0'],
        estira: ['1 1', '1.05 0.94', '1 1'],
        dur: 1.6,
        inclinar: 0,
        brazoIzq: [30, 95, 30],
        brazoDer: [-30, -95, -30],
        piernaIzq: [6, 22, 6],
        piernaDer: [-6, -22, -6],
        orejas: [0, 8, 0],
        cola: [-10, 10, -10],
        cabeza: [0],
        ojos: 'fuerza',
        boca: 'esfuerzo',
        enIzq: mancuerna,
        enDer: mancuerna,
      }
    case 'descansa':
      return {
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
        cabeza: [6, 9, 6],
        ojos: 'cerrados',
        boca: 'sonrisa',
        sentado: true,
      }
    case 'come':
      return {
        ...quieto,
        dur: 1.8,
        brazoIzq: [18],
        brazoDer: [138, 138, 100, 100, 138],
        cola: [-20, 20, -20],
        cabeza: [-3, 3, -3],
        ojos: 'felices',
        boca: 'mastica',
        enDer: manzana,
      }
    case 'agua':
      return {
        ...quieto,
        dur: 1.8,
        brazoIzq: [18],
        brazoDer: [A_VASO],
        cola: [-16, 16, -16],
        cabeza: [-3, 0, -3],
        ojos: 'abiertos',
        boca: 'sorbe',
        enDer: vaso(1.8),
      }
    case 'piensa':
      return {
        ...quieto,
        saltos: ['0 0'],
        dur: 2,
        brazoIzq: [20],
        brazoDer: [142, 134, 142],
        cola: [-10, 10, -10],
        cabeza: [-5, -8, -5],
        ojos: 'arriba',
        boca: 'sonrisa',
      }
    case 'anima':
      return {
        saltos: ['0 0', '0 -5', '0 0'],
        estira: ['1 1', '0.97 1.04', '1 1'],
        dur: 0.6,
        inclinar: 0,
        brazoIzq: [14],
        brazoDer: [-125, -105, -125],
        piernaIzq: [8],
        piernaDer: [-8],
        orejas: [-6, 10, -6],
        cola: [-30, 30, -30],
        cabeza: [0, -4, 0],
        ojos: 'abiertos',
        boca: 'grita',
      }
    case 'triste':
    case 'sale':
      return {
        saltos: ['0 0'],
        estira: ['1 1', '1.015 0.985', '1 1'],
        dur: 2.4,
        inclinar: 0,
        brazoIzq: [4],
        brazoDer: [-4],
        piernaIzq: [3],
        piernaDer: [-3],
        orejas: [10, 13, 10],
        cola: [40, 44, 40],
        cabeza: [0, 5, 0, -5, 0],
        ojos: 'tristes',
        boca: 'triste',
      }
    default:
      return {
        saltos: ['0 0', '0 -3', '0 0'],
        estira: ['1 1', '0.98 1.03', '1 1'],
        dur: 1,
        inclinar: 0,
        brazoIzq: [14],
        brazoDer: [-122, -95, -122],
        piernaIzq: [4],
        piernaDer: [-4],
        orejas: [0, 5, 0],
        cola: [-25, 25, -25],
        cabeza: [0, 6, 0, -4, 0],
        ojos: 'abiertos',
        boca: 'abierta',
      }
  }
}

const CORAZON = 'c-4 -6 -12 -2 -8 4 l8 8 l8 -8 c4 -6 -4 -10 -8 -4 z'

const extras = (pose: Pose, dur: number, r: Ropa): string => {
  if (pose === 'corre')
    return `<g stroke-linecap="round" stroke-width="5">
        ${[r.tela, r.banda, r.tela]
          .map(
            (color, i) =>
              `<path d="M${[14, 4, 16][i]} ${160 + i * 26} h${[30, 38, 24][i]}" stroke="${color}"><animate attributeName="opacity" dur="${dur}s" begin="${i * 0.15}s" ${SIEMPRE} values="1;0.2;1"/></path>`,
          )
          .join('')}
      </g>
      ${[0, 1]
        .map(
          (i) => `<circle cx="${92 - i * 18}" cy="262" r="6" fill="#ffffff" opacity="0">
        <animate attributeName="opacity" dur="${dur}s" begin="${i * dur * 0.5}s" ${SIEMPRE} values="0.5;0"/>
        <animate attributeName="r" dur="${dur}s" begin="${i * dur * 0.5}s" ${SIEMPRE} values="3;10"/>
      </circle>`,
        )
        .join('')}`
  if (pose === 'celebra')
    return ['#FF2E63', '#FFC94D', r.tela, r.banda, '#FF8A00', r.tela, '#FFC94D', '#FF2E63']
      .map((color, i) => {
        const x = 14 + i * 30
        const y = 20 + ((i * 53) % 170)
        return `<rect x="${x}" y="${y}" width="7" height="12" rx="2" fill="${color}" transform="rotate(${i * 40} ${x} ${y})">
          <animate attributeName="y" dur="${1.4 + (i % 3) * 0.3}s" begin="${-i * 0.17}s" ${SIEMPRE} values="-10;250"/></rect>`
      })
      .join('')
  if (pose === 'pesa')
    return `<path d="M190 52 q6 10 0 14 q-6 -4 0 -14 z" fill="#7FD8F5"><animate attributeName="opacity" dur="${dur}s" ${SIEMPRE} values="0;1;0"/></path>`
  if (pose === 'descansa')
    return `<g font-family="Arial, sans-serif" font-weight="bold" fill="${r.banda}">
        ${[0, 1, 2]
          .map(
            (i) => `<text x="${182 + i * 14}" y="${58 - i * 15}" font-size="${16 + i * 6}" opacity="${0.9 - i * 0.25}">z
          <animate attributeName="opacity" dur="${dur}s" begin="${i}s" ${SIEMPRE} values="0;1;0"/></text>`,
          )
          .join('')}
      </g>`
  if (pose === 'come')
    return [0, 1]
      .map(
        (i) => `<path d="M${196 + i * 18} ${62 - i * 26} ${CORAZON}" fill="${ROSA}">
        <animateTransform attributeName="transform" type="translate" dur="1.8s" begin="${i * 0.9}s" ${SIEMPRE} values="0 6;0 -12"/>
        <animate attributeName="opacity" dur="1.8s" begin="${i * 0.9}s" ${SIEMPRE} values="1;0"/></path>`,
      )
      .join('')
  if (pose === 'agua')
    return [0, 1, 2]
      .map(
        (i) =>
          `<path d="M${[194, 212, 34][i]} ${[70, 40, 60][i]} q8 12 0 17 q-8 -5 0 -17 z" fill="#54BEF5" opacity="0.85"><animate attributeName="opacity" dur="2.4s" begin="${i * 0.7}s" ${SIEMPRE} values="0.1;0.9;0.1"/></path>`,
      )
      .join('')
  if (pose === 'piensa')
    return `<circle cx="184" cy="42" r="4" fill="#fff"/><circle cx="194" cy="30" r="6" fill="#fff"/>
      <ellipse cx="212" cy="14" rx="24" ry="13" fill="#fff"/>
      ${[0, 1, 2]
        .map(
          (i) =>
            `<circle cx="${202 + i * 10}" cy="14" r="3" fill="${r.sombra}"><animate attributeName="opacity" dur="1.2s" begin="${i * 0.3}s" ${SIEMPRE} values="0.3;1;0.3"/></circle>`,
        )
        .join('')}`
  if (pose === 'anima')
    return `<path d="M196 44 l10 -10 M204 64 l14 -4 M184 32 l4 -14" ${trazo(4.5, r.tela)}><animate attributeName="opacity" dur="${dur}s" ${SIEMPRE} values="1;0.2;1"/></path>`
  return ''
}

/** Le rueda una lágrima por el cachete. */
const lagrima = `<path d="M84 106 q7 10 0 14 q-7 -4 0 -14 z" fill="#7FD0FF" stroke="#3A9AD9" stroke-width="1.4">
    <animateTransform attributeName="transform" type="translate" dur="2.6s" ${SIEMPRE} values="0 0;0 0;-2 26;-2 26" keyTimes="0;0.3;0.9;1"/>
    <animate attributeName="opacity" dur="2.6s" ${SIEMPRE} values="0;1;1;0" keyTimes="0;0.25;0.8;1"/></path>`

/* Se va por la puerta: primero mira y niega con la cabeza, la puerta se abre, camina hacia ella y se cierra. */
const ABRE = 2.6
const ANDA = 3.3
const LLEGA = 5
const unaVez = (tipo: 'translate' | 'scale', de: string, a: string, empieza: number, dur: number) =>
  `<animateTransform attributeName="transform" type="${tipo}" additive="sum" begin="${empieza}s" dur="${dur}s" fill="freeze" calcMode="spline" keySplines="0.45 0 0.55 1" values="${de};${a}"/>`

const figura = (pose: Pose, ritmo: number, r: Ropa): string => {
  const base = accionDe(pose)
  const a = { ...base, dur: base.dur / Math.min(2.5, Math.max(0.4, ritmo)) }
  const s = a.sentado ? 22 : 0
  const piso = 258
  const pasos = pose === 'sale'
  const triste = pasos || pose === 'triste'
  return `<ellipse cx="120" cy="${piso + 6}" rx="50" ry="7" fill="#000" opacity="0.28"/>
  ${extras(pose, a.dur, r)}
  <g>${mover(a.saltos, a.dur)}${pasos ? mover(['0 0', '0 -4', '0 0'], 0.45, 'translate', ANDA) : ''}
   <g transform="translate(120 ${piso})"><g>${mover(a.estira, a.dur, 'scale')}<g transform="translate(-120 ${-piso}) rotate(${a.inclinar} 120 ${piso})">
    <g transform="translate(146 ${210 + s})"><g>${giro(a.cola, a.dur * 0.5)}
      <path d="M0 0 C14 -4 24 -18 22 -36 C32 -30 34 -8 16 6 Z" fill="${PELO}" ${T()}/>
      <path d="M22 -36 C30 -31 32 -22 29 -17 C24 -21 22 -28 22 -36 Z" fill="${CREMA}"/>
    </g></g>
    ${
      a.sentado
        ? ''
        : miembro(
            107,
            226,
            pasos ? [3, 20, 3, -14, 3] : a.piernaIzq,
            pasos ? 0.9 : a.dur,
            pierna(-1, r),
            pasos ? ANDA : 0,
          ) +
          miembro(
            133,
            226,
            pasos ? [-3, -18, -3, 16, -3] : a.piernaDer,
            pasos ? 0.9 : a.dur,
            pierna(1, r),
            pasos ? ANDA : 0,
          )
    }
    <rect x="107" y="${128 + s}" width="26" height="36" rx="9" fill="${PELO}" ${T()}/>
    <ellipse cx="120" cy="${188 + s}" rx="34" ry="${38 - s * 0.3}" fill="url(#pelo)"/>
    <g clip-path="url(#torso)">
      <path d="M80 ${148 + s} h20 q4 14 20 14 q16 0 20 -14 h20 v80 h-80 z" fill="${r.tela}"/>
      <path d="M80 ${208 + s} h80 v30 h-80 z" fill="${SHORT}"/>
    </g>
    <ellipse cx="120" cy="${188 + s}" rx="34" ry="${38 - s * 0.3}" fill="none" ${T()}/>
    <path d="M92 ${208 + s} q-2 13 4 17 h20 l4 -5 l4 5 h20 q6 -4 4 -17 q-28 9 -56 0 z" fill="${SHORT}" ${T()}/>
    ${a.sentado ? suela(-1, r) + suela(1, r) : ''}
    ${pose === 'descansa' ? `<path d="M90 ${154 + s} q30 22 60 0 l4 13 q-34 22 -68 0 z" fill="#fff" ${T(2)}/>` : ''}
    <path d="M97 ${158 + s} q23 15 46 0" ${trazo(6, r.banda)}/>
    <circle cx="120" cy="${171 + s}" r="7" fill="#FFD25C" stroke="#D9962A" stroke-width="1.8"/>
    ${miembro(92, 168 + s, a.brazoIzq, a.dur, brazo(a.enIzq ?? ''))}
    ${a.brazoDer[0] < 0 ? miembro(148, 168 + s, a.brazoDer, a.dur, brazo(a.enDer ?? '')) : ''}
    <g transform="translate(120 ${140 + s})"><g>${giro(a.cabeza, a.dur * (pose === 'hola' ? 2 : 1))}<g transform="translate(-120 -138)">
      ${cabeza(a.ojos, a.boca, a.orejas, a.dur, r)}
      ${triste ? lagrima : ''}
    </g></g></g>
    ${a.brazoDer[0] < 0 ? '' : miembro(148, 168 + s, a.brazoDer, a.dur, brazo(a.enDer ?? ''))}
   </g></g></g>
  </g>`
}

const marco = (
  defs: string,
  ancho: number,
  dentro: string,
  s = 0,
) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ancho} ${ALTO}">
  <defs>
    <radialGradient id="pelo" cx="0.4" cy="0.3" r="0.85"><stop offset="0" stop-color="${PELO_LUZ}"/><stop offset="1" stop-color="${PELO}"/></radialGradient>
    <clipPath id="torso"><ellipse cx="120" cy="${188 + s}" rx="34" ry="${38 - s * 0.3}"/></clipPath>
    ${defs}
  </defs>
  ${dentro}
</svg>`

/** Quita toda animación SMIL: la pose queda en su primer cuadro. */
const sinAnimar = (svg: string) => svg.replace(/<animate(Transform)?\b[^>]*\/>/g, '')

/** Ancho de la escena de la puerta: más larga que una pose normal. */
export const ANCHO_PUERTA = 360
const puerta = (r: Ropa, abierta: boolean) => `
  <rect x="244" y="84" width="94" height="178" rx="6" fill="#1A1410" stroke="#C08A5A" stroke-width="8"/>
  <path d="M248 258 L262 100 H320 L334 258 Z" fill="#FFD98A" opacity="0.3"/>
  ${
    abierta
      ? ''
      : `<g transform="translate(334 0)"><g>${unaVez('scale', '1 1', '0.16 1', ABRE, 0.7)}${unaVez('scale', '1 1', '6.2 1', LLEGA + 0.15, 0.5)}
        <rect x="-86" y="88" width="86" height="170" rx="3" fill="#9C6238" stroke="#6B3F20" stroke-width="3"/>
        <rect x="-74" y="102" width="62" height="60" rx="4" fill="none" stroke="#6B3F20" stroke-width="3"/>
        <rect x="-74" y="178" width="62" height="64" rx="4" fill="none" stroke="#6B3F20" stroke-width="3"/>
        <circle cx="-76" cy="170" r="5" fill="#FFD25C"/></g></g>`
  }`

/** La escena de «no te quedan protectores»: te mira decepcionado y se va por la puerta. */
export const svgPuerta = (r: Ropa = ROPA, quieto = false): string => {
  const perro = `<g>${unaVez('translate', '0 0', '171 12', ANDA, LLEGA - ANDA)}
      <animate attributeName="opacity" begin="${LLEGA - 0.2}s" dur="0.3s" fill="freeze" values="1;0"/>
      <g transform="translate(120 258)"><g>${unaVez('scale', '1 1', '0.66 0.66', ANDA, LLEGA - ANDA)}<g transform="translate(-120 -258)">${figura('sale', 1, r)}</g></g></g></g>`
  const svg = marco('', ANCHO_PUERTA, quieto ? puerta(r, true) + perro : puerta(r, false) + perro)
  return quieto ? sinAnimar(svg) : svg
}

export const svgMascota = (pose: Pose, ritmo = 1, quieto = false, r: Ropa = ROPA): string => {
  const valida = POSES.includes(pose) ? pose : 'hola'
  const s = valida === 'descansa' ? 22 : 0
  const svg = marco(
    `<radialGradient id="aura" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="${r.tela}" stop-opacity="0.24"/><stop offset="1" stop-color="${r.tela}" stop-opacity="0"/></radialGradient>`,
    ANCHO,
    `<circle cx="120" cy="150" r="118" fill="url(#aura)"/>${figura(valida, ritmo, r)}`,
    s,
  )
  return quieto ? sinAnimar(svg) : svg
}
