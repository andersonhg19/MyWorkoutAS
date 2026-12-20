import React, { useEffect, useState } from 'react'

import { useMenosMovimiento } from '@hooks/useMenosMovimiento'

import { Texto } from './Texto'

interface Props extends Omit<React.ComponentProps<typeof Texto>, 'children'> {
  valor: number
  /** Cómo se escribe cada paso: «12:30», «2,4». */
  formato: (v: number) => string
}

const DURA_MS = 600
const PASO_MS = 40

/** Una cifra que sube desde cero al aparecer. El lector de pantalla oye solo el resultado. */
export const CifraViva: React.FC<Props> = ({ valor, formato, ...resto }) => {
  const menos = useMenosMovimiento()
  const [parte, setParte] = useState(0)
  useEffect(() => {
    if (menos) return
    const inicio = Date.now()
    const r = setInterval(() => {
      const x = Math.min(1, (Date.now() - inicio) / DURA_MS)
      setParte(1 - (1 - x) ** 3)
      if (x >= 1) clearInterval(r)
    }, PASO_MS)
    return () => clearInterval(r)
  }, [valor, menos])
  return (
    <Texto peso="cifra" {...resto} accessibilityLabel={formato(valor)}>
      {formato(menos ? valor : valor * parte)}
    </Texto>
  )
}
