/*
 * Animaciones de movimiento propias: una figura de trazos gruesos y redondeados que repite cada ejercicio en
 * bucle, como los videos cortos de las apps de entreno (Nike Training Club, Seven, Fitbod), pero dibujada aquí
 * en SVG con SMIL: pesa unos pocos KB, se ve nítida en cualquier pantalla y no usa imágenes de terceros.
 *
 * Cada animación es una lista de cuadros. Un cuadro son las articulaciones de la figura; los trazos se arman
 * siempre en el mismo orden, así el SVG solo interpola puntos entre cuadros.
 */
type P = readonly [number, number]

/** De perfil, mirando a la derecha. Lo "2" es el lado de atrás (se dibuja más tenue). */
interface Lado {
  h: P
  s: P
  c: P
  e: P
  m: P
  r: P
  p: P
  e2: P
  m2: P
  r2: P
  p2: P
}
/** De frente. I = izquierda de la figura (a la izquierda del dibujo), D = derecha. */
interface Frente {
  h: P
  n: P
  c: P
  sI: P
  sD: P
  eI: P
  eD: P
  mI: P
  mD: P
  hI: P
  hD: P
  rI: P
  rD: P
  pI: P
  pD: P
}

interface Extra {
  /** Mancuernas: en qué puntos van. */
  pesas?: P[]
  /** Banda elástica: de un punto fijo a la mano. */
  banda?: [P, P]
  rueda?: P
}

interface Cuadro {
  trazos: { a: P; b: P; ancho: number; atras?: boolean }[]
  cabeza: P
  extra: Extra
}

interface Animacion {
  cuadros: Cuadro[]
  /** Segundos de una vuelta completa. */
  dura: number
  suelo?: boolean
  pared?: boolean
}

const lado = (j: Lado, extra: Extra = {}): Cuadro => ({
  cabeza: j.h,
  extra,
  trazos: [
    { a: j.s, b: j.e2, ancho: 9, atras: true },
    { a: j.e2, b: j.m2, ancho: 8, atras: true },
    { a: j.c, b: j.r2, ancho: 11, atras: true },
    { a: j.r2, b: j.p2, ancho: 9, atras: true },
    { a: j.s, b: j.c, ancho: 17 },
    { a: j.c, b: j.r, ancho: 12 },
    { a: j.r, b: j.p, ancho: 10 },
    { a: j.s, b: j.e, ancho: 10 },
    { a: j.e, b: j.m, ancho: 9 },
  ],
})

const frente = (j: Frente, extra: Extra = {}): Cuadro => ({
  cabeza: j.h,
  extra,
  trazos: [
    { a: j.hI, b: j.rI, ancho: 12 },
    { a: j.rI, b: j.pI, ancho: 10 },
    { a: j.hD, b: j.rD, ancho: 12 },
    { a: j.rD, b: j.pD, ancho: 10 },
    { a: j.n, b: j.c, ancho: 19 },
    { a: j.sI, b: j.sD, ancho: 11 },
    { a: j.sI, b: j.eI, ancho: 10 },
    { a: j.eI, b: j.mI, ancho: 9 },
    { a: j.sD, b: j.eD, ancho: 10 },
    { a: j.eD, b: j.mD, ancho: 9 },
  ],
})

/* Posturas base. El piso está en y = 148. */
const DE_PIE: Lado = {
  h: [104, 30],
  s: [100, 50],
  c: [98, 94],
  e: [98, 72],
  m: [100, 93],
  e2: [95, 72],
  m2: [96, 93],
  r: [100, 121],
  p: [98, 148],
  r2: [95, 121],
  p2: [92, 148],
}
const FRENTE: Frente = {
  h: [100, 28],
  n: [100, 47],
  c: [100, 93],
  sI: [84, 51],
  sD: [116, 51],
  eI: [80, 73],
  eD: [120, 73],
  mI: [79, 95],
  mD: [121, 95],
  hI: [92, 95],
  hD: [108, 95],
  rI: [90, 122],
  rD: [110, 122],
  pI: [88, 148],
  pD: [112, 148],
}
/** Boca arriba, cabeza a la izquierda, rodillas dobladas. */
const ACOSTADO: Lado = {
  h: [46, 138],
  s: [64, 141],
  c: [108, 141],
  e: [84, 146],
  m: [104, 146],
  e2: [82, 145],
  m2: [102, 145],
  r: [130, 116],
  p: [150, 146],
  r2: [126, 116],
  p2: [146, 146],
}
/** En cuatro apoyos, mirando a la derecha. */
const CUATRO: Lado = {
  h: [142, 100],
  s: [126, 108],
  c: [78, 110],
  e: [126, 127],
  m: [127, 146],
  e2: [122, 127],
  m2: [123, 146],
  r: [78, 146],
  p: [52, 146],
  r2: [74, 146],
  p2: [48, 146],
}

const ANIMACIONES = {
  flexion: {
    dura: 2.4,
    suelo: true,
    cuadros: [
      lado({
        p: [38, 146],
        p2: [34, 146],
        r: [62, 137],
        r2: [58, 137],
        c: [86, 127],
        s: [138, 111],
        h: [155, 102],
        e: [140, 129],
        m: [142, 147],
        e2: [136, 129],
        m2: [138, 147],
      }),
      lado({
        p: [38, 146],
        p2: [34, 146],
        r: [62, 141],
        r2: [58, 141],
        c: [88, 137],
        s: [140, 133],
        h: [158, 127],
        e: [126, 124],
        m: [142, 147],
        e2: [122, 124],
        m2: [138, 147],
      }),
    ],
  },
  flexion_rodillas: {
    dura: 2.4,
    suelo: true,
    cuadros: [
      lado({
        p: [50, 136],
        p2: [46, 136],
        r: [74, 146],
        r2: [70, 146],
        c: [100, 128],
        s: [140, 111],
        h: [156, 102],
        e: [141, 129],
        m: [142, 147],
        e2: [137, 129],
        m2: [138, 147],
      }),
      lado({
        p: [50, 136],
        p2: [46, 136],
        r: [74, 146],
        r2: [70, 146],
        c: [102, 138],
        s: [142, 133],
        h: [158, 127],
        e: [127, 124],
        m: [142, 147],
        e2: [123, 124],
        m2: [138, 147],
      }),
    ],
  },
  flexion_pared: {
    dura: 2.4,
    pared: true,
    cuadros: [
      lado({
        p: [78, 148],
        p2: [74, 148],
        r: [86, 122],
        r2: [82, 122],
        c: [96, 97],
        s: [128, 66],
        h: [143, 56],
        e: [146, 76],
        m: [164, 70],
        e2: [143, 76],
        m2: [161, 70],
      }),
      lado({
        p: [78, 148],
        p2: [74, 148],
        r: [88, 122],
        r2: [84, 122],
        c: [102, 98],
        s: [140, 72],
        h: [155, 64],
        e: [146, 56],
        m: [164, 70],
        e2: [143, 56],
        m2: [161, 70],
      }),
    ],
  },
  press_suelo: {
    dura: 2.4,
    suelo: true,
    cuadros: [
      lado({ ...ACOSTADO, e: [80, 140], m: [72, 124], e2: [77, 140], m2: [69, 124] }, { pesas: [[72, 122]] }),
      lado({ ...ACOSTADO, e: [70, 116], m: [68, 94], e2: [67, 116], m2: [65, 94] }, { pesas: [[68, 92]] }),
    ],
  },
  pullover: {
    dura: 2.8,
    suelo: true,
    cuadros: [
      lado({ ...ACOSTADO, e: [46, 128], m: [28, 134], e2: [44, 127], m2: [26, 133] }, { pesas: [[26, 132]] }),
      lado({ ...ACOSTADO, e: [68, 118], m: [72, 98], e2: [66, 118], m2: [70, 98] }, { pesas: [[71, 96]] }),
    ],
  },
  remo: {
    dura: 2.4,
    cuadros: [
      lado(
        {
          p: [92, 148],
          p2: [84, 148],
          r: [100, 122],
          r2: [92, 122],
          c: [84, 92],
          s: [130, 74],
          h: [146, 66],
          e: [130, 96],
          m: [130, 119],
          e2: [126, 96],
          m2: [126, 119],
        },
        {
          pesas: [
            [130, 121],
            [126, 121],
          ],
        },
      ),
      lado(
        {
          p: [92, 148],
          p2: [84, 148],
          r: [100, 122],
          r2: [92, 122],
          c: [84, 92],
          s: [130, 74],
          h: [146, 66],
          e: [110, 66],
          m: [118, 92],
          e2: [106, 66],
          m2: [114, 92],
        },
        {
          pesas: [
            [118, 94],
            [114, 94],
          ],
        },
      ),
    ],
  },
  remo_banda: {
    dura: 2.4,
    suelo: true,
    cuadros: [
      lado(
        {
          c: [76, 138],
          s: [82, 92],
          h: [88, 74],
          r: [110, 140],
          p: [146, 140],
          r2: [108, 141],
          p2: [144, 141],
          e: [106, 106],
          m: [130, 112],
          e2: [103, 106],
          m2: [127, 112],
        },
        {
          banda: [
            [150, 136],
            [130, 112],
          ],
        },
      ),
      lado(
        {
          c: [76, 138],
          s: [80, 92],
          h: [86, 74],
          r: [110, 140],
          p: [146, 140],
          r2: [108, 141],
          p2: [144, 141],
          e: [64, 104],
          m: [90, 110],
          e2: [61, 104],
          m2: [87, 110],
        },
        {
          banda: [
            [150, 136],
            [90, 110],
          ],
        },
      ),
    ],
  },
  bisagra: {
    dura: 2.8,
    cuadros: [
      lado(DE_PIE, { pesas: [[100, 95]] }),
      lado(
        {
          ...DE_PIE,
          c: [84, 94],
          s: [130, 70],
          h: [146, 62],
          e: [130, 94],
          m: [130, 117],
          e2: [126, 94],
          m2: [126, 117],
          r: [101, 122],
          r2: [96, 122],
        },
        { pesas: [[130, 119]] },
      ),
    ],
  },
  press: {
    dura: 2.4,
    cuadros: [
      frente(
        { ...FRENTE, eI: [70, 66], mI: [72, 46], eD: [130, 66], mD: [128, 46] },
        {
          pesas: [
            [72, 44],
            [128, 44],
          ],
        },
      ),
      frente(
        { ...FRENTE, eI: [78, 32], mI: [82, 10], eD: [122, 32], mD: [118, 10] },
        {
          pesas: [
            [82, 8],
            [118, 8],
          ],
        },
      ),
    ],
  },
  jalon: {
    dura: 2.4,
    cuadros: [
      frente(
        { ...FRENTE, eI: [80, 30], mI: [84, 8], eD: [120, 30], mD: [116, 8] },
        {
          banda: [
            [84, 8],
            [116, 8],
          ],
        },
      ),
      frente(
        { ...FRENTE, eI: [70, 72], mI: [78, 50], eD: [130, 72], mD: [122, 50] },
        {
          banda: [
            [78, 50],
            [122, 50],
          ],
        },
      ),
    ],
  },
  lateral: {
    dura: 2.4,
    cuadros: [
      frente(
        { ...FRENTE, eI: [80, 73], mI: [80, 95], eD: [120, 73], mD: [120, 95] },
        {
          pesas: [
            [80, 97],
            [120, 97],
          ],
        },
      ),
      frente(
        { ...FRENTE, eI: [63, 56], mI: [43, 54], eD: [137, 56], mD: [157, 54] },
        {
          pesas: [
            [41, 54],
            [159, 54],
          ],
        },
      ),
    ],
  },
  frontal: {
    dura: 2.4,
    cuadros: [
      lado(DE_PIE, { pesas: [[100, 95]] }),
      lado({ ...DE_PIE, e: [120, 54], m: [142, 50], e2: [117, 54], m2: [139, 50] }, { pesas: [[144, 50]] }),
    ],
  },
  encoge: {
    dura: 2,
    cuadros: [
      frente(FRENTE, {
        pesas: [
          [79, 97],
          [121, 97],
        ],
      }),
      frente(
        { ...FRENTE, sI: [84, 44], sD: [116, 44], eI: [80, 66], eD: [120, 66], mI: [79, 88], mD: [121, 88] },
        {
          pesas: [
            [79, 90],
            [121, 90],
          ],
        },
      ),
    ],
  },
  curl: {
    dura: 2.4,
    cuadros: [
      frente(
        { ...FRENTE, eI: [82, 74], mI: [82, 96], eD: [118, 74], mD: [118, 96] },
        {
          pesas: [
            [82, 98],
            [118, 98],
          ],
        },
      ),
      frente(
        { ...FRENTE, eI: [82, 74], mI: [84, 54], eD: [118, 74], mD: [116, 54] },
        {
          pesas: [
            [84, 52],
            [116, 52],
          ],
        },
      ),
    ],
  },
  triceps: {
    dura: 2.4,
    cuadros: [
      lado({ ...DE_PIE, e: [110, 14], m: [94, 30], e2: [106, 14], m2: [92, 30] }, { pesas: [[93, 32]] }),
      lado({ ...DE_PIE, e: [110, 14], m: [114, -8], e2: [106, 14], m2: [112, -8] }, { pesas: [[113, -10]] }),
    ],
  },
  patada_triceps: {
    dura: 2.4,
    cuadros: [
      lado(
        {
          p: [92, 148],
          p2: [84, 148],
          r: [100, 122],
          r2: [92, 122],
          c: [84, 92],
          s: [130, 74],
          h: [146, 66],
          e: [112, 76],
          m: [116, 98],
          e2: [126, 96],
          m2: [127, 118],
        },
        { pesas: [[116, 100]] },
      ),
      lado(
        {
          p: [92, 148],
          p2: [84, 148],
          r: [100, 122],
          r2: [92, 122],
          c: [84, 92],
          s: [130, 74],
          h: [146, 66],
          e: [112, 76],
          m: [88, 74],
          e2: [126, 96],
          m2: [127, 118],
        },
        { pesas: [[86, 74]] },
      ),
    ],
  },
  plancha: {
    dura: 3,
    suelo: true,
    cuadros: [
      lado({
        p: [38, 146],
        p2: [34, 146],
        r: [62, 139],
        r2: [58, 139],
        c: [88, 131],
        s: [136, 124],
        h: [153, 116],
        e: [136, 146],
        m: [158, 146],
        e2: [132, 146],
        m2: [154, 146],
      }),
      lado({
        p: [38, 146],
        p2: [34, 146],
        r: [62, 138],
        r2: [58, 138],
        c: [88, 128],
        s: [136, 122],
        h: [153, 114],
        e: [136, 146],
        m: [158, 146],
        e2: [132, 146],
        m2: [154, 146],
      }),
    ],
  },
  plancha_rodillas: {
    dura: 3,
    suelo: true,
    cuadros: [
      lado({
        p: [48, 140],
        p2: [44, 140],
        r: [72, 146],
        r2: [68, 146],
        c: [96, 132],
        s: [136, 124],
        h: [153, 116],
        e: [136, 146],
        m: [158, 146],
        e2: [132, 146],
        m2: [154, 146],
      }),
      lado({
        p: [48, 140],
        p2: [44, 140],
        r: [72, 146],
        r2: [68, 146],
        c: [96, 129],
        s: [136, 122],
        h: [153, 114],
        e: [136, 146],
        m: [158, 146],
        e2: [132, 146],
        m2: [154, 146],
      }),
    ],
  },
  plancha_lateral: {
    dura: 3,
    suelo: true,
    cuadros: [
      lado({
        p: [40, 146],
        p2: [44, 142],
        r: [66, 142],
        r2: [68, 138],
        c: [92, 137],
        s: [134, 112],
        h: [150, 101],
        e: [134, 146],
        m: [156, 146],
        e2: [118, 122],
        m2: [98, 126],
      }),
      lado({
        p: [40, 146],
        p2: [44, 142],
        r: [66, 134],
        r2: [68, 130],
        c: [92, 121],
        s: [134, 110],
        h: [150, 99],
        e: [134, 146],
        m: [156, 146],
        e2: [118, 112],
        m2: [98, 112],
      }),
    ],
  },
  abdominal: {
    dura: 2.4,
    suelo: true,
    cuadros: [
      lado({ ...ACOSTADO, e: [56, 128], m: [46, 132], e2: [54, 128], m2: [44, 132] }),
      lado({ ...ACOSTADO, s: [72, 128], h: [58, 116], e: [64, 112], m: [54, 116], e2: [62, 112], m2: [52, 116] }),
    ],
  },
  abdominal_inverso: {
    dura: 2.4,
    suelo: true,
    cuadros: [
      lado({ ...ACOSTADO, c: [104, 141], r: [112, 112], p: [136, 112], r2: [109, 113], p2: [133, 113] }),
      lado({ ...ACOSTADO, c: [100, 132], r: [92, 102], p: [116, 96], r2: [89, 103], p2: [113, 97] }),
    ],
  },
  bicho: {
    dura: 3.6,
    suelo: true,
    cuadros: [
      lado({
        ...ACOSTADO,
        e: [68, 118],
        m: [70, 96],
        e2: [66, 118],
        m2: [68, 96],
        r: [114, 114],
        p: [138, 116],
        r2: [111, 115],
        p2: [135, 117],
      }),
      lado({
        ...ACOSTADO,
        e: [46, 130],
        m: [26, 126],
        e2: [66, 118],
        m2: [68, 96],
        r: [114, 114],
        p: [138, 116],
        r2: [134, 132],
        p2: [162, 138],
      }),
      lado({
        ...ACOSTADO,
        e: [68, 118],
        m: [70, 96],
        e2: [66, 118],
        m2: [68, 96],
        r: [114, 114],
        p: [138, 116],
        r2: [111, 115],
        p2: [135, 117],
      }),
      lado({
        ...ACOSTADO,
        e: [68, 118],
        m: [70, 96],
        e2: [44, 130],
        m2: [24, 126],
        r: [136, 132],
        p: [164, 138],
        r2: [111, 115],
        p2: [135, 117],
      }),
    ],
  },
  rueda: {
    dura: 3.2,
    suelo: true,
    cuadros: [
      lado(
        {
          p: [46, 144],
          p2: [42, 144],
          r: [70, 146],
          r2: [66, 146],
          c: [80, 112],
          s: [104, 84],
          h: [118, 74],
          e: [114, 108],
          m: [122, 130],
          e2: [111, 108],
          m2: [119, 130],
        },
        { rueda: [122, 138] },
      ),
      lado(
        {
          p: [46, 144],
          p2: [42, 144],
          r: [70, 146],
          r2: [66, 146],
          c: [96, 128],
          s: [142, 120],
          h: [158, 113],
          e: [160, 126],
          m: [172, 132],
          e2: [157, 126],
          m2: [169, 132],
        },
        { rueda: [172, 138] },
      ),
    ],
  },
  giro: {
    dura: 2.4,
    suelo: true,
    cuadros: [
      frente(
        {
          ...FRENTE,
          h: [93, 52],
          n: [95, 70],
          c: [100, 120],
          sI: [80, 76],
          sD: [109, 72],
          eI: [72, 94],
          eD: [88, 96],
          mI: [70, 110],
          mD: [72, 110],
          hI: [92, 121],
          hD: [108, 121],
          rI: [78, 132],
          rD: [122, 132],
          pI: [86, 146],
          pD: [114, 146],
        },
        { pesas: [[71, 112]] },
      ),
      frente(
        {
          ...FRENTE,
          h: [107, 52],
          n: [105, 70],
          c: [100, 120],
          sI: [91, 72],
          sD: [120, 76],
          eI: [112, 96],
          eD: [128, 94],
          mI: [128, 110],
          mD: [130, 110],
          hI: [92, 121],
          hD: [108, 121],
          rI: [78, 132],
          rD: [122, 132],
          pI: [86, 146],
          pD: [114, 146],
        },
        { pesas: [[129, 112]] },
      ),
    ],
  },
  puente: {
    dura: 2.4,
    suelo: true,
    cuadros: [
      lado({ ...ACOSTADO, s: [60, 142], h: [44, 140], e: [80, 146], m: [100, 146], c: [108, 141], r: [130, 116] }),
      lado({
        ...ACOSTADO,
        s: [60, 142],
        h: [44, 140],
        e: [80, 146],
        m: [100, 146],
        c: [110, 118],
        r: [134, 110],
        r2: [130, 110],
      }),
    ],
  },
  superman: {
    dura: 2.8,
    suelo: true,
    cuadros: [
      lado({
        h: [152, 136],
        s: [136, 141],
        c: [96, 141],
        e: [156, 146],
        m: [176, 146],
        e2: [154, 145],
        m2: [174, 145],
        r: [72, 146],
        p: [48, 146],
        r2: [70, 145],
        p2: [46, 145],
      }),
      lado({
        h: [154, 130],
        s: [136, 139],
        c: [96, 141],
        e: [156, 134],
        m: [176, 126],
        e2: [154, 145],
        m2: [174, 145],
        r: [72, 146],
        p: [48, 146],
        r2: [72, 138],
        p2: [48, 128],
      }),
    ],
  },
  pajaro: {
    dura: 3,
    suelo: true,
    cuadros: [lado(CUATRO), lado({ ...CUATRO, e: [146, 104], m: [167, 100], r2: [54, 110], p2: [30, 108] })],
  },
  gato: {
    dura: 4,
    suelo: true,
    cuadros: [
      lado({ ...CUATRO, h: [143, 96], s: [126, 106], c: [78, 106] }),
      lado({ ...CUATRO, h: [139, 114], s: [126, 102], c: [78, 102] }),
    ],
  },
  sentadilla: {
    dura: 2.6,
    cuadros: [
      lado({ ...DE_PIE, e: [110, 70], m: [128, 72], e2: [107, 70], m2: [125, 72] }),
      lado({
        ...DE_PIE,
        c: [76, 118],
        s: [96, 72],
        h: [106, 54],
        r: [110, 118],
        r2: [105, 118],
        p: [98, 148],
        p2: [92, 148],
        e: [116, 80],
        m: [136, 80],
        e2: [113, 80],
        m2: [133, 80],
      }),
    ],
  },
  marcha: {
    dura: 1.4,
    cuadros: [
      lado({ ...DE_PIE, r: [122, 98], p: [120, 124], e: [86, 70], m: [80, 90], e2: [110, 68], m2: [120, 82] }),
      lado(DE_PIE),
      lado({ ...DE_PIE, r2: [118, 98], p2: [116, 124], e: [112, 68], m: [122, 82], e2: [84, 70], m2: [78, 90] }),
      lado(DE_PIE),
    ],
  },
  boxeo: {
    dura: 1.2,
    cuadros: [
      lado({
        ...DE_PIE,
        p: [112, 148],
        r: [108, 121],
        p2: [84, 148],
        r2: [90, 121],
        e: [126, 52],
        m: [150, 50],
        e2: [110, 70],
        m2: [116, 52],
      }),
      lado({
        ...DE_PIE,
        p: [112, 148],
        r: [108, 121],
        p2: [84, 148],
        r2: [90, 121],
        e: [112, 70],
        m: [118, 52],
        e2: [110, 70],
        m2: [116, 52],
      }),
      lado({
        ...DE_PIE,
        p: [112, 148],
        r: [108, 121],
        p2: [84, 148],
        r2: [90, 121],
        e: [112, 70],
        m: [118, 52],
        e2: [124, 52],
        m2: [148, 50],
      }),
      lado({
        ...DE_PIE,
        p: [112, 148],
        r: [108, 121],
        p2: [84, 148],
        r2: [90, 121],
        e: [112, 70],
        m: [118, 52],
        e2: [110, 70],
        m2: [116, 52],
      }),
    ],
  },
  circulos: {
    dura: 2,
    cuadros: [
      frente({ ...FRENTE, eI: [62, 44], mI: [42, 38], eD: [138, 44], mD: [158, 38] }),
      frente({ ...FRENTE, eI: [62, 52], mI: [40, 54], eD: [138, 52], mD: [160, 54] }),
      frente({ ...FRENTE, eI: [62, 58], mI: [44, 68], eD: [138, 58], mD: [156, 68] }),
      frente({ ...FRENTE, eI: [64, 52], mI: [48, 52], eD: [136, 52], mD: [152, 52] }),
    ],
  },
  estirar: {
    dura: 4,
    cuadros: [
      frente({
        ...FRENTE,
        h: [94, 30],
        n: [96, 49],
        eI: [84, 28],
        mI: [92, 8],
        eD: [110, 28],
        mD: [100, 6],
        sI: [81, 54],
        sD: [112, 50],
      }),
      frente({
        ...FRENTE,
        h: [106, 30],
        n: [104, 49],
        eI: [90, 28],
        mI: [100, 6],
        eD: [116, 28],
        mD: [108, 8],
        sI: [88, 50],
        sD: [119, 54],
      }),
    ],
  },
  respira: {
    dura: 4,
    cuadros: [frente(FRENTE), frente({ ...FRENTE, h: [100, 26], n: [100, 45], sI: [83, 48], sD: [117, 48] })],
  },
} satisfies Record<string, Animacion>

export type IdMovimiento = keyof typeof ANIMACIONES
export const MOVIMIENTOS = Object.keys(ANIMACIONES) as IdMovimiento[]

const sinTildes = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

/** Reglas en orden: la primera que encaja gana. Por nombre, así sirve para rutinas, fuerza y lo que venga. */
const REGLAS: [RegExp, IdMovimiento][] = [
  [/flexion.*(pared|mesa|inclinada)|plancha en la pared/, 'flexion_pared'],
  [/flexion.*rodillas/, 'flexion_rodillas'],
  [/flexion/, 'flexion'],
  [/press de pecho|aperturas|rompecraneos/, 'press_suelo'],
  [/pullover/, 'pullover'],
  [/remo.*(banda|toalla)/, 'remo_banda'],
  [/remo/, 'remo'],
  [/jalon/, 'jalon'],
  [/peso muerto|bisagra|balanceo con kettlebell|swing/, 'bisagra'],
  [/press|arnold/, 'press'],
  [/lateral con mini|paso lateral/, 'marcha'],
  [/elevacion lateral|separacion|tiron a la cara|pajaros/, 'lateral'],
  [/elevacion frontal/, 'frontal'],
  [/encogimiento/, 'encoge'],
  [/patada de triceps/, 'patada_triceps'],
  [/triceps con banda/, 'curl'],
  [/triceps/, 'triceps'],
  [/curl/, 'curl'],
  [/plancha lateral/, 'plancha_lateral'],
  [/plancha con rodillas/, 'plancha_rodillas'],
  [/plancha/, 'plancha'],
  [/bicho/, 'bicho'],
  [/rueda/, 'rueda'],
  [/giro|pallof|lenador/, 'giro'],
  [/inverso|elevacion de piernas|velita|vela sostenida/, 'abdominal_inverso'],
  [/abdominal|hueco/, 'abdominal'],
  [/superman/, 'superman'],
  [/pajaro.perro|bird dog|patada de gluteo/, 'pajaro'],
  [/gato|nino/, 'gato'],
  [/puente|almeja|abduccion|hip thrust/, 'puente'],
  [/sentadilla|zancada|burpee|sentarse y levantarse|subida a un escalon|extension de rodilla/, 'sentadilla'],
  [/golpes|boxeo/, 'boxeo'],
  [/marcha|paseo con|rodilla al codo|patada al frente|escalador|talones|cardio/, 'marcha'],
  [/circulos de brazos/, 'circulos'],
  [/estira|abre el pecho|cadera 90/, 'estirar'],
]

export const movimientoDe = (nombre: string): IdMovimiento => {
  const n = sinTildes(nombre)
  return REGLAS.find(([r]) => r.test(n))?.[1] ?? 'respira'
}

const f = (n: number) => String(Math.round(n * 10) / 10)

/** Anima un atributo entre cuadros con aceleración suave, y vuelve al primero para cerrar el bucle. */
const animar = (atributo: string, valores: number[], dura: number) => {
  if (valores.every((v) => v === valores[0])) return ''
  const lista = [...valores, valores[0]]
  const pasos = lista.length - 1
  const tiempos = lista.map((_, i) => f(i / pasos)).join(';')
  const curvas = Array.from({ length: pasos }, () => '.45 0 .55 1').join(';')
  return `<animate attributeName="${atributo}" values="${lista.map(f).join(';')}" keyTimes="${tiempos}" calcMode="spline" keySplines="${curvas}" dur="${dura}s" repeatCount="indefinite"/>`
}

const COLORES_FIGURA = { a: '#A6F43C', b: '#22D88B', atras: '#2E8FA6', pesa: '#E9E7F5', banda: '#2EC7E6' }

/** El SVG completo de una animación; con `quieto` muestra solo el primer cuadro (para miniaturas o movimiento reducido). */
export const svgMovimiento = (id: IdMovimiento, quieto = false): string => {
  const an: Animacion = ANIMACIONES[id]
  const cuadros = quieto ? an.cuadros.slice(0, 1) : an.cuadros
  const d = an.dura
  const base = cuadros[0]
  const lineas = base.trazos
    .map((t, i) => {
      const anim = ['x1', 'y1', 'x2', 'y2']
        .map((attr, k) =>
          animar(
            attr,
            cuadros.map((q) => q.trazos[i][k < 2 ? 'a' : 'b'][k % 2]),
            d,
          ),
        )
        .join('')
      const color = t.atras ? COLORES_FIGURA.atras : 'url(#cuerpo)'
      return `<line x1="${f(t.a[0])}" y1="${f(t.a[1])}" x2="${f(t.b[0])}" y2="${f(t.b[1])}" stroke="${color}" stroke-width="${t.ancho}" stroke-linecap="round" opacity="${t.atras ? 0.55 : 1}">${anim}</line>`
    })
    .join('')
  const punto = (sel: (q: Cuadro) => P | undefined, dibujo: (x: string, y: string, anim: string) => string) => {
    const p0 = sel(base)
    if (!p0) return ''
    const anim =
      animar(
        'cx',
        cuadros.map((q) => sel(q)?.[0] ?? p0[0]),
        d,
      ) +
      animar(
        'cy',
        cuadros.map((q) => sel(q)?.[1] ?? p0[1]),
        d,
      )
    return dibujo(f(p0[0]), f(p0[1]), anim)
  }
  const cabeza = punto(
    (q) => q.cabeza,
    (x, y, anim) => `<circle cx="${x}" cy="${y}" r="12" fill="url(#cuerpo)">${anim}</circle>`,
  )
  const pesas = (base.extra.pesas ?? [])
    .map((_, i) =>
      punto(
        (q) => q.extra.pesas?.[i],
        (x, y, anim) =>
          `<circle cx="${x}" cy="${y}" r="7" fill="${COLORES_FIGURA.pesa}" stroke="#2B2940" stroke-width="3">${anim}</circle>`,
      ),
    )
    .join('')
  const rueda = punto(
    (q) => q.extra.rueda,
    (x, y, anim) =>
      `<circle cx="${x}" cy="${y}" r="9" fill="none" stroke="${COLORES_FIGURA.pesa}" stroke-width="4">${anim}</circle>`,
  )
  const banda = base.extra.banda
    ? (() => {
        const anim = (['x1', 'y1', 'x2', 'y2'] as const)
          .map((attr, k) =>
            animar(
              attr,
              cuadros.map((q) => q.extra.banda![k < 2 ? 0 : 1][k % 2]),
              d,
            ),
          )
          .join('')
        const [[x1, y1], [x2, y2]] = base.extra.banda
        return `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${COLORES_FIGURA.banda}" stroke-width="3.5" stroke-linecap="round">${anim}</line>`
      })()
    : ''
  const suelo = an.suelo
    ? `<rect x="14" y="148" width="172" height="7" rx="3.5" fill="#7C5CFF" opacity=".35"/>`
    : `<ellipse cx="100" cy="151" rx="46" ry="5" fill="#000" opacity=".28"/>`
  const pared = an.pared ? `<rect x="166" y="-10" width="8" height="160" rx="3" fill="#7C5CFF" opacity=".35"/>` : ''
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -20 200 180">` +
    `<defs><linearGradient id="cuerpo" gradientUnits="userSpaceOnUse" x1="20" y1="-10" x2="180" y2="160"><stop offset="0" stop-color="${COLORES_FIGURA.a}"/><stop offset="1" stop-color="${COLORES_FIGURA.b}"/></linearGradient>` +
    `<radialGradient id="brillo"><stop offset="0" stop-color="#A6F43C" stop-opacity=".18"/><stop offset="1" stop-color="#A6F43C" stop-opacity="0"/></radialGradient></defs>` +
    `<circle cx="100" cy="82" r="86" fill="url(#brillo)"/>${suelo}${pared}${banda}${lineas}${cabeza}${pesas}${rueda}</svg>`
  )
}

/** Cuántos cuadros tiene: sirve para las pruebas. */
export const cuadrosDe = (id: IdMovimiento) => ANIMACIONES[id].cuadros.length
export const estructuraDe = (id: IdMovimiento) =>
  (ANIMACIONES[id].cuadros as Cuadro[]).map(
    (q) => `${q.trazos.length}|${q.extra.pesas?.length ?? 0}|${q.extra.banda ? 1 : 0}|${q.extra.rueda ? 1 : 0}`,
  )
