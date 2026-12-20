import React from 'react'

import Svg, { Circle, Path, Rect } from 'react-native-svg'

export type NombreIcono = 'hoy' | 'planes' | 'cuerpo' | 'amigos' | 'perfil' | keyof typeof TRAZOS

/* Íconos de un solo trazo sobre una rejilla de 24. Nada de emojis: cada teléfono los pinta distinto. */
const TRAZOS = {
  chevron: 'M9 5l7 7-7 7',
  atras: 'M15 5l-7 7 7 7',
  cerrar: 'M6 6l12 12M18 6L6 18',
  filtros: 'M4 7h16M7 12h10M10 17h4',
  editar: 'M4 20l1-4L16 5l3 3L8 19l-4 1zM14 7l3 3',
  borrar: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
  arriba: 'M12 19V5M6 11l6-6 6 6',
  abajo: 'M12 5v14M6 13l6 6 6-6',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  estrella: 'M12 3l2.7 5.8 6.3.8-4.6 4.3 1.2 6.3L12 17.1l-5.6 3.1 1.2-6.3L3 9.6l6.3-.8z',
  reloj:
    'M8 7h8a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM9 7l.6-4h4.8L15 7M9 17l.6 4h4.8l.6-4M12 10v2.2l1.5 1',
  comida: 'M7 3v7M4.5 3v4.5a2.5 2.5 0 0 0 5 0V3M7 10v11M17 21v-7M17 14c-2 0-3-2-3-5.500s1.200-5.500 3-5.500z',
  snack:
    'M12 7c-2-1.600-7-1.500-7 4.500 0 5 3.500 9 5.500 9 .8 0 1-.5 1.500-.5s.7.500 1.500.5c2 0 5.500-4 5.500-9 0-6-5-6.100-7-4.500zM12 7c0-2 1-3.500 3-4',
  bebida: 'M6 8h12l-1.300 13H7.300zM8 8l.5-3h7l.5 3M13 5l1-3h3',
  cafe: 'M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 11h1.500a2.500 2.500 0 0 1 0 5H17M8 3v2.500M12.500 3v2.500',
  relojArena: 'M6 3h12M6 21h12M7.500 3v3.500L12 12l4.500-5.500V3M7.500 21v-3.500L12 12l4.500 5.500V21',
  bluetooth: 'M7 7.500l10 9L12 21V3l5 4.500-10 9',
  alerta: 'M12 4L2.500 20h19zM12 10v4.500M12 17.300v.2',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5.500M12 7.600v.2',
  medalla: 'M12 9a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM8 10L5 3h5l2 5 2-5h5l-3 7',
  historial: 'M4 12a8 8 0 1 0 2.500-5.800L4 8.500M4 4v4.500h4.500M12 8v4.500l3 1.800',
  meta: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 11.900v.2',
  pausa: 'M8 5v14M16 5v14',
  campana: 'M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15zM10 21h4',
  cinta: 'M3 18h15l2-3M17 15L19 4h-4M6 18v2M16 18v2',
  telefono: 'M8 3h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM11 18h2',
  idioma: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18',
  candado: 'M6 11h12v10H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3M12 15v2',
  salir: 'M14 4H6v16h8M10 12h11M17 8l4 4-4 4',
  personas: 'M4 8h13l-3-3M20 16H7l3 3',
  ajustes: 'M4 7h9M17 7h3M15 5v4M4 17h3M11 17h9M9 15v4',
  compartir: 'M12 15V3M8 7l4-4 4 4M6 11H5v10h14V11h-1',
  escudo:
    'M12 3l7.500 2.500v6c0 4.800-3.200 8-7.500 9.500-4.300-1.500-7.500-4.700-7.500-9.500v-6zM8.500 12l2.500 2.500 4.500-5',
  color:
    'M12 3a9 9 0 1 0 0 18c1.500 0 2-1 1.500-2.200-.6-1.500.3-2.800 2-2.800H18a3 3 0 0 0 3-3.200C20.700 7 16.800 3 12 3zM7.500 12v.2M10 8v.2M14.500 8v.2',
  luna: 'M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z',
} as const

/** Íconos de línea de las pestañas, dibujados aquí para no cargar una fuente de íconos. */
export const Icono: React.FC<{ nombre: NombreIcono; color: string; tam?: number }> = ({ nombre, color, tam = 26 }) => {
  const trazo = {
    stroke: color,
    strokeWidth: 2,
    fill: 'none',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  } as const
  return (
    <Svg
      width={tam}
      height={tam}
      viewBox="0 0 24 24"
      accessibilityElementsHidden
      importantForAccessibility="no"
      /* Sobre un degradado el ícono quedaba debajo: así se pinta en su orden. */
      style={{ position: 'relative', zIndex: 0 }}
    >
      {nombre in TRAZOS && <Path d={TRAZOS[nombre as keyof typeof TRAZOS]} {...trazo} />}
      {nombre === 'hoy' && (
        <Path d="M12 2c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.3 1.6 1.2 2.5 2 2.5-1-3 0-6 1-8z" {...trazo} />
      )}
      {nombre === 'planes' && (
        <>
          <Rect x={3} y={5} width={18} height={16} rx={3} {...trazo} />
          <Path d="M3 10h18M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2" {...trazo} />
        </>
      )}
      {nombre === 'cuerpo' && (
        <>
          <Rect x={3} y={4} width={18} height={17} rx={4} {...trazo} />
          <Path d="M8 9a5 5 0 0 1 8 0l-2.5 2.5M12 12l1.5-1.5" {...trazo} />
        </>
      )}
      {nombre === 'amigos' && (
        <>
          <Circle cx={9} cy={8} r={3.2} {...trazo} />
          <Circle cx={17} cy={9} r={2.5} {...trazo} />
          <Path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M15 14.5c3 0 6 1.8 6 5" {...trazo} />
        </>
      )}
      {nombre === 'perfil' && (
        <>
          <Circle cx={12} cy={8} r={4} {...trazo} />
          <Path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8" {...trazo} />
        </>
      )}
    </Svg>
  )
}
