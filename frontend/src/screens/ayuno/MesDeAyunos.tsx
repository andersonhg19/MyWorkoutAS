import React, { useState } from 'react'

import { View } from 'react-native'

import { Boton } from '@componentes/Boton'
import { Grafica } from '@componentes/Grafica'
import { Llama } from '@componentes/Llama'
import { Panel } from '@componentes/Panel'
import { Texto } from '@componentes/Texto'
import { useCuenta } from '@contextos/Cuenta'
import { useT } from '@contextos/Idioma'
import { useDatos } from '@hooks/useDatos'
import { aHorasMin, mesDeAyunos, rachaDeAyunos } from '@logica/ayuno'
import { Unidades, pesoA, unidadPeso } from '@logica/cuerpo'
import { aDia, aFecha, aMes } from '@logica/formato'
import type { Ayuno } from '@servicios/casa'
import { PALETAS, RADIO, useColores } from '@tema'

const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
/** El servidor guarda a la vista los últimos 90 ayunos: más atrás el calendario saldría vacío sin estarlo. */
const MESES_ATRAS = 2
const DIAS_PESO = 30

/** Un mes de ayunos de un vistazo: lleno = meta cumplida, borde = ayuno sin llegar a la meta. */
export const MesDeAyunos: React.FC<{ historial: Ayuno[] }> = ({ historial }) => {
  const c = useColores()
  const t = useT()
  const [atras, setAtras] = useState(0)
  const hoy = new Date()
  const mes = new Date(hoy.getFullYear(), hoy.getMonth() - atras, 1)
  const { huecos, dias } = mesDeAyunos(historial, mes)
  const racha = rachaDeAyunos(historial, hoy)
  const cumplidos = dias.filter((d) => d.cumplido).length
  const celdas = [...Array.from({ length: huecos }, () => null), ...dias]
  return (
    <Panel titulo={t('ayuno.mes', 'Tu mes')}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Boton
          texto=""
          icono="atras"
          etiqueta={t('ayuno.mes_antes', 'Mes anterior')}
          clase="plano"
          alto={44}
          inactivo={atras >= MESES_ATRAS}
          alTocar={() => setAtras(atras + 1)}
        />
        <Texto peso="fuerte" style={{ flex: 1, textAlign: 'center' }}>
          {aMes(mes)}
        </Texto>
        <Boton
          texto=""
          icono="chevron"
          etiqueta={t('ayuno.mes_despues', 'Mes siguiente')}
          clase="plano"
          alto={44}
          inactivo={atras === 0}
          alTocar={() => setAtras(atras - 1)}
        />
      </View>
      <View style={{ flexDirection: 'row' }}>
        {DIAS.map((d) => (
          <Texto key={d} tam="mini" color={c.tinta2} style={{ width: `${100 / 7}%`, textAlign: 'center' }}>
            {d}
          </Texto>
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {celdas.map((d, n) => (
          <View
            key={d?.fecha ?? `h${n}`}
            style={{ width: `${100 / 7}%`, height: 44, alignItems: 'center', justifyContent: 'center' }}
          >
            {d && (
              <View
                accessible
                accessibilityLabel={
                  d.horas
                    ? t(
                        d.cumplido ? 'ayuno.dia_si' : 'ayuno.dia_no',
                        d.cumplido ? '{d}: {h}, meta cumplida' : '{d}: {h}',
                        {
                          d: aDia(d.fecha),
                          h: aHorasMin(d.horas),
                        },
                      )
                    : t('ayuno.dia_nada', '{d}: sin ayuno', { d: aDia(d.fecha) })
                }
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: RADIO.pastilla,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: d.horas || d.fecha === aFecha(hoy) ? 2 : 0,
                  borderColor: d.horas ? PALETAS.ayuno[0] : c.linea,
                  backgroundColor: d.cumplido ? PALETAS.ayuno[0] : 'transparent',
                }}
              >
                <Texto tam="nota" peso={d.cumplido ? 'fuerte' : undefined} color={d.cumplido ? c.sobreFoto : c.tinta2}>
                  {String(d.dia)}
                </Texto>
              </View>
            )}
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Llama viva={racha > 0} tam={32} />
        <Texto style={{ flex: 1 }}>
          {racha > 1
            ? t('ayuno.racha', '{n} días seguidos cumpliendo tu meta. Este mes llevas {m}.', { n: racha, m: cumplidos })
            : t('ayuno.racha_mes', 'Días con la meta cumplida este mes: {m}.', { m: cumplidos })}
        </Texto>
      </View>
    </Panel>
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
    <Panel titulo={t('ayuno.peso', 'Tu peso en estos 30 días')}>
      <Grafica puntos={puntos} unidad={unidadPeso(u)} descripcion={t('ayuno.peso', 'Tu peso en estos 30 días')} />
      <Texto tam="nota" color={c.tinta2}>
        {t('ayuno.peso_nota', 'De un día a otro sube y baja por agua y comida: mira la línea completa, no un punto.')}
      </Texto>
    </Panel>
  )
}
