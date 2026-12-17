/* Los anillos de hoy, como en FitShow y el reloj: minutos activos, kcal, pasos y distancia, cada uno contra la meta
   que puso la persona. Sin meta no hay anillo: se muestra solo lo hecho. Kcal y pasos son estimados ("≈"). */
import React from 'react'

import { View } from 'react-native'

import { useT } from '@contextos/Idioma'
import { useDatos } from '@hooks/useDatos'
import { CLAVE, Metas, Metrica, NOMBRE_METRICA, RANGOS, formatear, parteDeMeta, totalesDelDia } from '@logica/metas'
import { RADIO, useColores } from '@tema'

import { Anillos, COLORES_ANILLOS, UnAnillo } from './Anillos'
import { Boton } from './Boton'
import { Mascota } from './Mascota'
import { Texto } from './Texto'

const ORDEN: Metrica[] = ['minutos', 'kcal', 'pasos', 'km']

export const AnillosDelDia: React.FC<{ metas: Metas | undefined; hoy: string; alPonerMetas: () => void }> = ({
  metas,
  hoy,
  alPonerMetas,
}) => {
  const c = useColores()
  const t = useT()
  const { dato } = useDatos('hoy-sesiones', (api) => api.historial(0))
  const totales = totalesDelDia(dato?.content ?? [], hoy)
  const conMeta = ORDEN.filter((m) => metas?.[CLAVE[m]])
  const anillos: UnAnillo[] = conMeta.map((m) => {
    const r = RANGOS[m]
    const meta = metas?.[CLAVE[m]] ?? 0
    return {
      nombre: t(`metas.${m}`, NOMBRE_METRICA[m]),
      texto: `${r.estimada ? '≈ ' : ''}${formatear(m, totales[m])} / ${formatear(m, meta)} ${r.unidad}`,
      parte: parteDeMeta(metas, m, totales) ?? 0,
      colores: COLORES_ANILLOS[ORDEN.indexOf(m)],
    }
  })
  /* Sin culpa: si la última sesión fue hace 7 días o más, la bienvenida es alegre y propone poco. */
  const ultima = dato?.content?.[0]?.dia
  const vuelve =
    !!ultima && ultima !== hoy && (Date.parse(`${hoy}T12:00:00`) - Date.parse(`${ultima}T12:00:00`)) / 864e5 >= 7
  const cumplidas = conMeta.filter((m) => (parteDeMeta(metas, m, totales) ?? 0) >= 1).length
  return (
    <View style={{ borderRadius: RADIO.panel, padding: 16, gap: 12, backgroundColor: c.superficie }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Texto tam={18} peso="cifra" role="heading" style={{ flex: 1, textTransform: 'uppercase' }}>
          {t('hoy.tu_dia', 'Tu día')}
        </Texto>
        {conMeta.length > 0 && (
          <Texto tam={14} color={c.tinta2}>
            {t('hoy.cumplidas', '{n} de {m} metas', { n: cumplidas, m: conMeta.length })}
          </Texto>
        )}
      </View>
      {conMeta.length > 0 && cumplidas === conMeta.length && (
        <Mascota
          pose="celebra"
          tam={72}
          dice={t('hoy.anillos_cerrados', '¡Cerraste tus anillos de hoy! Medido, no regalado.')}
        />
      )}
      {vuelve && (
        <Mascota pose="hola" tam={72} dice={t('hoy.volviste', '¡Volviste! Hoy algo suave: 15 minutos ya cuentan.')} />
      )}
      {conMeta.length ? (
        <Anillos anillos={anillos} tam={132} leyenda="lado" />
      ) : (
        <>
          <Texto tam={15} color={c.tinta2}>
            {t(
              'hoy.sin_metas',
              'Hoy llevas {min} min activos y {km} km. Pon tus metas del día y te muestro los anillos.',
              { min: totales.minutos, km: formatear('km', totales.km) },
            )}
          </Texto>
          <Boton texto={t('hoy.poner_metas', 'Poner mis metas')} alTocar={alPonerMetas} />
        </>
      )}
    </View>
  )
}
