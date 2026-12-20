import React, { useState } from 'react'

import { View } from 'react-native'

import { Grafica } from '@componentes/Grafica'
import { Llama } from '@componentes/Llama'
import { Mes } from '@componentes/Mes'
import { Seccion } from '@componentes/Seccion'
import { Texto } from '@componentes/Texto'
import { useCuenta } from '@contextos/Cuenta'
import { useT } from '@contextos/Idioma'
import { useDatos } from '@hooks/useDatos'
import { aHorasMin, mesDeAyunos, rachaDeAyunos } from '@logica/ayuno'
import { Unidades, pesoA, unidadPeso } from '@logica/cuerpo'
import { aDia, aFecha } from '@logica/formato'
import type { Ayuno } from '@servicios/casa'
import { PALETAS, useColores } from '@tema'

/** El servidor guarda a la vista los últimos 90 ayunos: más atrás el calendario saldría vacío sin estarlo. */
const MESES_ATRAS = 2
const DIAS_PESO = 30

/** Un mes de ayunos de un vistazo: lleno = meta cumplida, borde = ayuno sin llegar a la meta. */
export const MesDeAyunos: React.FC<{ historial: Ayuno[] }> = ({ historial }) => {
  const t = useT()
  const c = useColores()
  const hoy = new Date()
  const [mes, setMes] = useState(hoy)
  const dias = new Map(mesDeAyunos(historial, mes).dias.map((d) => [d.fecha, d]))
  const racha = rachaDeAyunos(historial, hoy)
  const cumplidos = [...dias.values()].filter((d) => d.cumplido).length
  return (
    <Seccion titulo={t('ayuno.mes', 'Tu mes')}>
      <Mes
        mesesAtras={MESES_ATRAS}
        alCambiar={setMes}
        pintar={(fecha) => {
          const d = dias.get(fecha)
          const nombre = aDia(fecha)
          if (!d?.horas) return { etiqueta: t('ayuno.dia_nada', '{d}: sin ayuno', { d: nombre }) }
          const datos = { d: nombre, h: aHorasMin(d.horas) }
          return d.cumplido
            ? {
                colores: PALETAS.ayuno,
                tinta: c.sobreFoto,
                etiqueta: t('ayuno.dia_si', '{d}: {h}, meta cumplida', datos),
              }
            : { borde: PALETAS.ayuno[0], etiqueta: t('ayuno.dia_no', '{d}: {h}', datos) }
        }}
      />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Llama viva={racha > 0} tam={32} />
        <Texto style={{ flex: 1 }}>
          {racha > 1
            ? t('ayuno.racha', '{n} días seguidos cumpliendo tu meta. Este mes llevas {m}.', { n: racha, m: cumplidos })
            : t('ayuno.racha_mes', 'Días con la meta cumplida este mes: {m}.', { m: cumplidos })}
        </Texto>
      </View>
    </Seccion>
  )
}

/** Peso y ayuno juntos, sin prometer que uno cause el otro. No sale para quien pidió no ver peso. */
export const PesoConAyuno: React.FC<{ unidades?: Unidades }> = ({ unidades: u = 'metrico' }) => {
  const t = useT()
  const c = useColores()
  const { perfil } = useCuenta()
  const { dato } = useDatos('medidas', (a) => a.medidas())
  if (!perfil || perfil.entreno.cribado?.alimentacion) return null
  const desde = new Date()
  desde.setDate(desde.getDate() - DIAS_PESO)
  const puntos = (dato ?? [])
    .filter((m) => m.pesoKg && m.fecha >= aFecha(desde))
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
    .map((m) => ({ fecha: m.fecha, valor: pesoA(m.pesoKg!, u) }))
  if (puntos.length < 2) return null
  return (
    <Seccion titulo={t('ayuno.peso', 'Tu peso en estos 30 días')}>
      <Grafica puntos={puntos} unidad={unidadPeso(u)} descripcion={t('ayuno.peso', 'Tu peso en estos 30 días')} />
      <Texto tam="nota" color={c.tinta2}>
        {t('ayuno.peso_nota', 'De un día a otro sube y baja por agua y comida: mira la línea completa, no un punto.')}
      </Texto>
    </Seccion>
  )
}
