import React, { useEffect, useMemo, useState } from 'react'

import { Pressable, View } from 'react-native'

import { Acordeon } from '@componentes/Acordeon'
import { Boton } from '@componentes/Boton'
import { Chips } from '@componentes/Chips'
import { Degradado } from '@componentes/Degradado'
import { Movimiento } from '@componentes/Movimiento'
import { Pagina, Panel } from '@componentes/Panel'
import { Tarjeta } from '@componentes/Tarjeta'
import { Texto } from '@componentes/Texto'
import { conConsejos } from '@config'
import { useCuenta } from '@contextos/Cuenta'
import { useT } from '@contextos/Idioma'
import { escribir, leer } from '@logica/almacen'
import { aFecha } from '@logica/formato'
import { RADIO, useColores } from '@tema'

import {
  Bloque,
  Implemento,
  NOMBRE_IMPLEMENTO,
  NOMBRE_REGION,
  Preferencias,
  Region,
  aRutina,
  armarRutina,
  duracionBloque,
  posibles,
  preferenciasIniciales,
} from '../fuerza'
import type { Rutina } from '../rutinas'
import type { Comun } from './comun'

export const CLAVE_RUTINA_MIA = 'mwas.rutinaMia'
const clavePrefs = (usuario?: number) => `mwas.fuerza.${usuario ?? 'sin'}`
const claveUltima = (usuario?: number) => `mwas.fuerza.ultima.${usuario ?? 'sin'}`

export const leerRutinaMia = () => leer<Rutina>(CLAVE_RUTINA_MIA)

/** Botones que se prenden y apagan; varios a la vez. */
const Varios = <V extends string>({
  rotulo,
  opciones,
  elegidos,
  alCambiar,
}: {
  rotulo: string
  opciones: readonly (readonly [V, string])[]
  elegidos: readonly V[]
  alCambiar: (v: V[]) => void
}) => {
  const c = useColores()
  return (
    <View style={{ gap: 8 }}>
      <Texto tam={14} peso="fuerte" color={c.tinta2} style={{ textTransform: 'uppercase', letterSpacing: 1 }}>
        {rotulo}
      </Texto>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {opciones.map(([v, texto]) => {
          const si = elegidos.includes(v)
          return (
            <Pressable
              key={v}
              accessibilityRole="checkbox"
              accessibilityLabel={`${rotulo}: ${texto}`}
              accessibilityState={{ checked: si }}
              onPress={() => alCambiar(si ? elegidos.filter((x) => x !== v) : [...elegidos, v])}
              style={({ pressed }) => ({
                minHeight: 44,
                paddingHorizontal: 16,
                borderRadius: RADIO.pastilla,
                justifyContent: 'center',
                overflow: 'hidden',
                backgroundColor: si ? 'transparent' : c.hundido,
                borderWidth: 1,
                borderColor: si ? 'transparent' : c.linea,
                transform: [{ scale: pressed ? 0.95 : 1 }],
              })}
            >
              {si && <Degradado colores={c.degradado} radio={RADIO.pastilla} />}
              <Texto tam={15} peso="fuerte" color={si ? c.sobreAccion : c.tinta}>
                {`${si ? '✓ ' : ''}${texto}`}
              </Texto>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

const dosis = (b: Bloque) =>
  b.ejercicio.tipo === 'tiempo'
    ? `${b.series} × ${b.segundos} s${b.ejercicio.porLado ? ' por lado' : ''}`
    : `${b.series} × ${b.reps}${b.ejercicio.porLado ? ' por lado' : ''}`

/** Preferencias guardadas por persona, para no elegir todo cada vez. */
const usePreferencias = () => {
  const { activa, perfil } = useCuenta()
  const sexo = perfil?.sexo
  const [p, setP] = useState<Preferencias | null>(null)
  useEffect(() => {
    void leer<Preferencias>(clavePrefs(activa?.userId)).then((x) =>
      setP({ ...preferenciasIniciales(sexo), ...x, sexo }),
    )
  }, [activa?.userId, sexo])
  const cambiar = (x: Partial<Preferencias>) =>
    setP((antes) => {
      const nuevo = { ...(antes ?? preferenciasIniciales(sexo)), ...x }
      void escribir(clavePrefs(activa?.userId), nuevo)
      return nuevo
    })
  return { p, cambiar, usuario: activa?.userId }
}

export const TarjetaFuerza: React.FC<{ ir: (r: string) => void }> = ({ ir }) => {
  const t = useT()
  return (
    <Tarjeta
      tipo="fuerza"
      pose="pesa"
      marca={t('fuerza.marca', 'A tu medida')}
      titulo={t('fuerza.titulo', 'Fuerza en casa')}
      sub={t('fuerza.sub', 'Con tus implementos y solo las zonas que quieras trabajar.')}
      etiqueta={t('fuerza.titulo', 'Fuerza en casa')}
      alTocar={() => ir('planes/fuerza')}
    />
  )
}

export const PantallaFuerza: React.FC<Comun> = ({ ir, ajustes }) => {
  const t = useT()
  const c = useColores()
  const { p, cambiar, usuario } = usePreferencias()
  const [ultima, setUltima] = useState<string[]>([])
  const [otra, setOtra] = useState(0)
  useEffect(() => {
    void leer<string[]>(claveUltima(usuario)).then((x) => setUltima(x ?? []))
  }, [usuario])
  const rutina = useMemo(
    () => (p ? armarRutina(p, `${aFecha()}#${otra}`, otra ? [] : ultima) : null),
    [p, ultima, otra],
  )
  if (!p || !rutina) return null
  const cuantos = posibles(p).length
  const minutosFuerza = Math.round(rutina.bloques.reduce((a, b) => a + duracionBloque(b), 0) / 60)
  const resumen = [
    t('fuerza.nivel_n', 'Nivel {n}', { n: p.nivel }),
    `${p.minutos} min`,
    p.regiones.map((r) => NOMBRE_REGION[r]).join(', '),
    p.implementos.map((x) => NOMBRE_IMPLEMENTO[x]).join(', '),
  ].join(' · ')
  const empezar = async () => {
    await escribir(CLAVE_RUTINA_MIA, aRutina(rutina))
    await escribir(
      claveUltima(usuario),
      rutina.bloques.map((b) => b.ejercicio.id),
    )
    ir('rutina/mia')
  }
  return (
    <Pagina
      titulo={t('fuerza.titulo', 'Fuerza en casa')}
      alVolver={{ texto: t('menu.planes', 'Planes'), ir: () => ir('planes') }}
    >
      <Panel titulo={t('fuerza.hoy', 'Tu rutina de hoy')} destacado>
        <Texto tam={15} color={c.tinta2}>
          {`${rutina.calentar} min ${t('fuerza.calentar', 'de calentamiento')} · ${minutosFuerza} min ${t('fuerza.de_fuerza', 'de fuerza')}${rutina.cardio ? ` · ${rutina.cardio} min ${t('fuerza.de_cardio', 'de cardio')}` : ''} · ${rutina.enfriar} min ${t('fuerza.estirar', 'para estirar')}`}
        </Texto>
        {rutina.bloques.map((b) => (
          <View
            key={b.ejercicio.id}
            style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 6 }}
            accessibilityLabel={`${b.ejercicio.nombre}, ${dosis(b)}`}
          >
            <View style={{ width: 52, height: 47, borderRadius: 12, backgroundColor: c.hundido, overflow: 'hidden' }}>
              <Movimiento nombre={b.ejercicio.nombre} tam={52} quieto />
            </View>
            <View style={{ flex: 1 }}>
              <Texto peso="fuerte">{b.ejercicio.nombre}</Texto>
              <Texto tam={14} color={c.tinta2}>
                {`${b.ejercicio.grupo} · ${t('fuerza.descanso', 'descanso {s} s', { s: b.descanso })}`}
              </Texto>
            </View>
            <Texto tam={18} peso="cifra">
              {dosis(b)}
            </Texto>
          </View>
        ))}
        {!rutina.bloques.length && !rutina.cardio && (
          <Texto>{t('fuerza.nada', 'Con eso no hay ejercicios: suma un implemento o una zona.')}</Texto>
        )}
        {conConsejos() && (
          <Texto tam={14} color={c.tinta2}>
            {t(
              'fuerza.reserva',
              'Termina cada serie sintiendo que podrías hacer 2 o 3 más. Si algo duele, para y cámbialo.',
            )}
          </Texto>
        )}
        <Boton
          texto={t('fuerza.empezar', 'Empezar rutina')}
          clase="principal"
          alto={60}
          inactivo={!rutina.bloques.length && !rutina.cardio}
          alTocar={() => void empezar()}
        />
        <Boton texto={t('fuerza.otra', 'Dame otra')} clase="plano" alTocar={() => setOtra((x) => x + 1)} />
      </Panel>
      <Acordeon titulo={t('fuerza.ajustar', 'Ajustar mi rutina')} resumen={resumen}>
        <Varios
          rotulo={t('fuerza.tengo', 'Tengo')}
          opciones={(Object.keys(NOMBRE_IMPLEMENTO) as Implemento[]).map((k) => [k, NOMBRE_IMPLEMENTO[k]] as const)}
          elegidos={p.implementos}
          alCambiar={(implementos) => cambiar({ implementos })}
        />
        <Varios
          rotulo={t('fuerza.zonas', 'Quiero trabajar')}
          opciones={(Object.keys(NOMBRE_REGION) as Region[]).map((k) => [k, NOMBRE_REGION[k]] as const)}
          elegidos={p.regiones}
          alCambiar={(regiones) => cambiar({ regiones: regiones.length ? regiones : ['core'] })}
        />
        <Varios
          rotulo={t('fuerza.rodilla', 'Rodillas')}
          opciones={[['si', t('fuerza.cuidar', 'Cuidar mis rodillas')] as const]}
          elegidos={p.cuidarRodilla ? ['si'] : []}
          alCambiar={(x) => cambiar({ cuidarRodilla: x.length > 0 })}
        />
        <Chips
          rotulo={t('fuerza.nivel', 'Nivel')}
          valor={p.nivel}
          opciones={([1, 2, 3, 4, 5] as const).map((n) => [n, String(n)] as const)}
          alElegir={(nivel) => cambiar({ nivel })}
        />
        <Chips
          rotulo={t('fuerza.minutos', 'Minutos')}
          valor={p.minutos}
          opciones={[15, 20, 30, 45, 60].map((n) => [n, `${n} min`] as const)}
          alElegir={(minutos) => cambiar({ minutos })}
        />
        <Texto tam={14} color={c.tinta2}>
          {t('fuerza.cuantos', '{n} ejercicios posibles con lo que elegiste.', { n: cuantos })}
        </Texto>
      </Acordeon>
      {conConsejos() && (
        <Texto tam={13} color={c.tinta2}>
          {t(
            'fuerza.base',
            'Basado en las guías del ACSM: fuerza 2 o 3 días por semana, 2 a 4 series de 10 a 15 repeticiones sin llegar al fallo. Peso: {kg} kg.',
            { kg: ajustes.pesoKg },
          )}
        </Texto>
      )}
    </Pagina>
  )
}
