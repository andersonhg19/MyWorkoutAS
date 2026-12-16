import React from 'react'

import Svg, { Circle, Path, Rect } from 'react-native-svg'

export type NombreIcono = 'hoy' | 'planes' | 'cuerpo' | 'amigos' | 'perfil'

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
    <Svg width={tam} height={tam} viewBox="0 0 24 24" accessibilityElementsHidden importantForAccessibility="no">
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
