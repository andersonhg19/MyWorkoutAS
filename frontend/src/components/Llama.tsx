import React, { useMemo } from 'react'

import { Image } from 'react-native'

import { useMenosMovimiento } from '@hooks/useMenosMovimiento'

/** Llama de la racha que tiembla como un GIF. Apagada (gris) si la racha es 0. */
export const svgLlama = (viva: boolean, quieta = false): string => {
  const tiembla = viva && !quieta
  const [a, b, d] = viva ? ['#FFC94D', '#FF8A00', '#FF2E63'] : ['#8A8AA0', '#5A5A70', '#3A3A4E']
  const temblor = tiembla
    ? `<animateTransform attributeName="transform" type="scale" additive="sum" dur="0.9s" repeatCount="indefinite"
        values="1 1;1.04 0.96;0.97 1.04;1 1"/>`
    : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 80">
  <defs><linearGradient id="l" x1="0" y1="1" x2="0" y2="0">
    <stop offset="0" stop-color="${d}"/><stop offset="0.6" stop-color="${b}"/><stop offset="1" stop-color="${a}"/>
  </linearGradient></defs>
  <g transform="translate(32 78)"><g>${temblor}
    <path transform="translate(-32 -78)" d="M32 4 C40 18 58 28 56 50 C55 66 45 76 32 76 C19 76 8 66 8 52 C8 40 15 33 20 27 C21 36 25 40 29 40 C25 28 27 16 32 4 Z" fill="url(#l)"/>
    <path transform="translate(-32 -78)" d="M32 40 C37 48 44 52 43 61 C42 69 37 73 32 73 C26 73 21 68 21 61 C21 55 25 52 27 49 C28 53 30 55 32 55 C30 50 30 45 32 40 Z" fill="${a}" opacity="0.9">
      ${tiembla ? '<animate attributeName="opacity" dur="0.6s" repeatCount="indefinite" values="0.9;0.6;0.9"/>' : ''}
    </path>
  </g></g>
</svg>`
}

export const Llama: React.FC<{ viva: boolean; tam?: number }> = ({ viva, tam = 40 }) => {
  const menos = useMenosMovimiento()
  const uri = useMemo(
    () => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgLlama(viva, menos))}`,
    [viva, menos],
  )
  return (
    <Image
      source={{ uri }}
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={{ width: tam, height: (tam * 80) / 64 }}
    />
  )
}
