import React from 'react'

import { Pressable, View } from 'react-native'

import { Medalla } from '@componentes/Medalla'
import { Barra, Pagina, Panel } from '@componentes/Panel'
import { Texto } from '@componentes/Texto'
import { useT } from '@contextos/Idioma'
import { useDatos } from '@hooks/useDatos'
import { Datos, Logro, corto, logrosDe, medallasDe } from '@logica/logros'
import type { ApiCasa } from '@servicios/casa'
import { useColores } from '@tema'

/** Todo lo necesario para calcularlos. El historial se trae entero (pocas páginas para dos personas). */
export const traerLogros = async (api: ApiCasa): Promise<Datos> => {
  const [semana, ayunos, medidas, primera] = await Promise.all([
    api.miSemana(),
    api.ayunos().catch(() => null),
    api.medidas().catch(() => []),
    api.historial(0),
  ])
  const resto = await Promise.all(
    Array.from({ length: Math.min(primera.totalPages, 25) - 1 }, (_, i) => api.historial(i + 1)),
  )
  return {
    semana,
    ayunos: ayunos?.historial ?? [],
    medidas,
    sesiones: [primera, ...resto].flatMap((p) => p.content),
  }
}

const MedallaDe: React.FC<{ l: Logro; tam?: number }> = ({ l, tam }) => {
  const meta = l.logrado ?? l.siguiente ?? 0
  return (
    <Medalla
      forma={l.familia.forma}
      colores={l.familia.colores}
      cifra={corto(meta)}
      unidad={l.familia.unidad}
      ganada={l.logrado !== null}
      tam={tam}
      descripcion={l.familia.rotulo.replace('{n}', String(meta))}
    />
  )
}

/** Para Perfil: la mejor medalla y cuántas llevas, como la tarjeta de Premios de Apple. */
export const TarjetaLogros: React.FC<{ alTocar: () => void }> = ({ alTocar }) => {
  const t = useT()
  const c = useColores()
  const { dato } = useDatos('logros', traerLogros)
  if (!dato) return null
  const l = logrosDe(dato)
  const n = medallasDe(l)
  const mejor = [...l].filter((x) => x.logrado !== null).sort((a, b) => b.parte - a.parte)[0] ?? l[0]
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('logros.titulo', 'Logros')}
      onPress={alTocar}
      style={({ pressed }) => ({
        backgroundColor: c.superficie,
        borderRadius: 24,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <MedallaDe l={mejor} tam={84} />
      <View style={{ flex: 1, gap: 2 }}>
        <Texto tam={20} peso="fuerte">
          {t('logros.titulo', 'Logros')}
        </Texto>
        <Texto color={c.tinta2}>
          {n === 1 ? t('logros.una', '1 medalla ganada') : t('logros.n', '{n} medallas ganadas', { n })}
        </Texto>
      </View>
      <Texto tam={22} color={c.tinta2}>
        ›
      </Texto>
    </Pressable>
  )
}

export const PantallaLogros: React.FC<{ volver: { texto: string; ir: () => void } }> = ({ volver }) => {
  const t = useT()
  const c = useColores()
  const { dato } = useDatos('logros', traerLogros)
  if (!dato) return <Pagina titulo={t('logros.titulo', 'Logros')} alVolver={volver} />
  const l = logrosDe(dato)
  return (
    <Pagina titulo={t('logros.titulo', 'Logros')} alVolver={volver}>
      <Panel destacado>
        <Texto tam={40} peso="cifra">
          {String(medallasDe(l))}
        </Texto>
        <Texto color={c.tinta2}>
          {medallasDe(l) === 1
            ? t('logros.total1', 'medalla ganada. Cada escalón suma una.')
            : t('logros.total', 'medallas ganadas. Cada escalón suma una.')}
        </Texto>
      </Panel>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {l.map((x) => (
          <View
            key={x.familia.id}
            style={{
              flexBasis: '46%',
              flexGrow: 1,
              backgroundColor: c.superficie,
              borderRadius: 24,
              padding: 14,
              alignItems: 'center',
              gap: 6,
            }}
          >
            <MedallaDe l={x} tam={104} />
            <Texto peso="fuerte" style={{ textAlign: 'center' }}>
              {x.familia.titulo}
            </Texto>
            <Texto tam={13} color={c.tinta2} style={{ textAlign: 'center' }}>
              {x.siguiente === null
                ? t('logros.todas', '¡Todas! {v}', { v: corto(x.valor) })
                : t('logros.vas', '{v} de {m} para la próxima', { v: corto(x.valor), m: corto(x.siguiente) })}
            </Texto>
            <View style={{ alignSelf: 'stretch' }}>
              <Barra parte={x.parte} descripcion={x.familia.titulo} />
            </View>
          </View>
        ))}
      </View>
    </Pagina>
  )
}
