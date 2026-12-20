/* Los anillos de hoy, como en el reloj: uno por meta. Cerrarlos todos es lo que hace que el día cuente. */
import React from 'react'

import { View } from 'react-native'

import { useT } from '@contextos/Idioma'
import { Metas, NOMBRE_METRICA, RANGOS, Totales, anillosDe, formatear } from '@logica/metas'
import { PALETAS, useColores } from '@tema'

import { Anillos } from './Anillos'
import { Boton } from './Boton'
import { Texto } from './Texto'

const COLOR = {
  minutos: PALETAS.anillos[0],
  kcal: PALETAS.anillos[1],
  pasos: PALETAS.anillos[2],
  km: PALETAS.anillos[3],
}

export const AnillosDelDia: React.FC<{ metas: Metas; hecho: Totales; alEditar?: () => void }> = ({
  metas,
  hecho,
  alEditar,
}) => {
  const c = useColores()
  const t = useT()
  const lista = anillosDe(metas, hecho)
  const cerrados = lista.filter((a) => a.parte >= 1).length
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44 }}>
        <Texto peso="fuerte" style={{ flex: 1 }} color={cerrados === lista.length ? c.accion : c.tinta}>
          {cerrados === lista.length
            ? t('hoy.cerrados', '¡Cerraste tus anillos!')
            : t('hoy.van', 'Tus anillos: {n} de {m}', { n: cerrados, m: lista.length })}
        </Texto>
        {alEditar && (
          <Boton
            texto={t('hoy.editar_metas', 'Editar')}
            etiqueta={t('hoy.editar_metas_x', 'Editar mis metas')}
            icono="editar"
            clase="plano"
            tam={16}
            alto={44}
            alTocar={alEditar}
          />
        )}
      </View>
      <Anillos
        tam={124}
        leyenda="lado"
        anillos={lista.map((a) => ({
          nombre: t(`metas.${a.metrica}`, NOMBRE_METRICA[a.metrica]),
          texto: `${formatear(a.metrica, a.hecho)} / ${formatear(a.metrica, a.meta)}${a.metrica === 'pasos' ? '' : ` ${RANGOS[a.metrica].unidad}`}`,
          parte: a.parte,
          colores: COLOR[a.metrica],
        }))}
      />
    </View>
  )
}
