import React, { useEffect, useRef, useState } from 'react'

import { View, useWindowDimensions } from 'react-native'

import { Categoria, RUTINAS, Rutina, duracionRutina, kcalRutina, pasoEn } from '@rutinas'

import { Boton } from '@componentes/Boton'
import { Degradado } from '@componentes/Degradado'
import { Mascota } from '@componentes/Mascota'
import { Barra, Pagina, Panel } from '@componentes/Panel'
import { Carrusel, Tarjeta } from '@componentes/Tarjeta'
import { Texto } from '@componentes/Texto'
import { useCuenta } from '@contextos/Cuenta'
import { useT } from '@contextos/Idioma'
import { guardarSesion } from '@logica/almacen'
import { aReloj, uuid } from '@logica/formato'
import { RADIO, useColores } from '@tema'
import { decir, mantenerPantalla, pitar } from '@utils/dispositivo'

import { leerRutinaMia } from './Fuerza'
import type { Comun } from './comun'

/** Lo mínimo para que cuente como entreno. */
const MINIMO_S = 60

const NOMBRE_CATEGORIA: Record<Categoria, string> = {
  tabata: 'Tabata',
  fuerza: 'Fuerza',
  cardio: 'Cardio',
  movilidad: 'Movilidad',
}

export const ListaRutinas: React.FC<{ ir: (r: string) => void }> = ({ ir }) => {
  const t = useT()
  const c = useColores()
  return (
    <Panel titulo={t('rutinas.titulo', 'Sin cinta: en casa')}>
      <Texto tam={15} color={c.tinta2}>
        {t(
          'rutinas.nota',
          'Sin saltos y con lo que hay en casa: una silla, la pared y una toalla. Cuentan para tu racha.',
        )}
      </Texto>
      <Carrusel>
        {RUTINAS.map((r) => (
          <Tarjeta
            key={r.id}
            tipo={r.categoria}
            ancho={236}
            alto={188}
            marca={NOMBRE_CATEGORIA[r.categoria]}
            titulo={r.nombre}
            datos={[
              `${Math.round(duracionRutina(r) / 60)} min`,
              `${Math.round(kcalRutina(r, 80))} kcal`,
              '●'.repeat(r.nivel),
            ]}
            etiqueta={`${r.nombre} · ${NOMBRE_CATEGORIA[r.categoria]}, ${Math.round(duracionRutina(r) / 60)} min`}
            alTocar={() => ir(`rutina/${r.id}`)}
          />
        ))}
      </Carrusel>
    </Panel>
  )
}

const usePasar = (corriendo: boolean, alPasar: (dt: number) => void) => {
  const ultimo = useRef(Date.now())
  const pasar = useRef(alPasar)
  pasar.current = alPasar
  useEffect(() => {
    if (!corriendo) return
    ultimo.current = Date.now()
    const r = setInterval(() => {
      const ahora = Date.now()
      pasar.current((ahora - ultimo.current) / 1000)
      ultimo.current = ahora
    }, 250)
    return () => clearInterval(r)
  }, [corriendo])
}

export const EnCurso: React.FC<{ rutina: Rutina; voz: boolean; pesoKg: number; alSalir: () => void }> = ({
  rutina: r,
  voz,
  pesoKg,
  alSalir,
}) => {
  const { activa, subir } = useCuenta()
  const t = useT()
  const c = useColores()
  const { width } = useWindowDimensions()
  const total = duracionRutina(r)
  const [s, setS] = useState(0)
  const [corriendo, setCorriendo] = useState(false)
  const [fin, setFin] = useState<{ segundos: number; kcal: number } | null>(null)
  const inicio = useRef<Date | null>(null)
  const anuncio = useRef(-1)
  const pitido = useRef(-1)

  useEffect(() => (corriendo ? mantenerPantalla() : undefined), [corriendo])
  usePasar(corriendo && !fin, (dt) => setS((x) => Math.min(total, x + dt)))

  const ahora = pasoEn(r, s)
  const paso = ahora ? r.pasos[ahora.n] : undefined
  const siguiente = ahora ? r.pasos[ahora.n + 1] : undefined

  const terminar = async (hasta: number) => {
    setCorriendo(false)
    const segundos = Math.round(hasta)
    const kcal = kcalRutina(r, pesoKg, segundos)
    setFin({ segundos, kcal })
    if (voz) decir(t('rutinas.fin_voz', '¡Terminaste! Buen trabajo.'))
    if (segundos < MINIMO_S || !inicio.current) return
    await guardarSesion({
      id: uuid(),
      inicio: inicio.current.toISOString(),
      fin: new Date().toISOString(),
      nombre: r.nombre,
      segundos,
      distanciaM: 0,
      desnivelM: 0,
      kcal,
      muestras: [],
      planRef: r.id,
      manual: true,
      usuario: activa?.userId,
      estado: activa ? 'pendiente' : undefined,
    }).catch(() => undefined)
    if (activa) void subir().catch(() => undefined)
  }

  /* Voz al cambiar de paso y pitidos en los 3 últimos segundos. */
  useEffect(() => {
    if (!ahora || !paso || !corriendo) return
    if (anuncio.current !== ahora.n) {
      anuncio.current = ahora.n
      if (voz) {
        decir(
          paso.tipo === 'pausa' ? `${paso.nombre}. Sigue: ${siguiente?.nombre ?? ''}` : `${paso.nombre}. ${paso.como}`,
        )
      }
    }
    const resta = Math.ceil(ahora.resta)
    if (resta <= 3 && resta >= 1 && pitido.current !== ahora.n * 10 + resta) {
      pitido.current = ahora.n * 10 + resta
      pitar(resta === 1)
    }
  }, [ahora, paso, siguiente, corriendo, voz])

  useEffect(() => {
    if (s >= total && !fin) void terminar(total)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s, total, fin])

  if (fin) {
    return (
      <Pagina titulo={r.nombre} alVolver={{ texto: t('comun.volver', 'Volver'), ir: alSalir }}>
        <Panel destacado>
          <Mascota
            pose="celebra"
            tam={140}
            dice={
              fin.segundos >= MINIMO_S
                ? t('rutinas.bien', '¡Lo hiciste! {m} min y unas {k} kcal. Ya cuenta para tu racha.', {
                    m: Math.round(fin.segundos / 60),
                    k: fin.kcal,
                  })
                : t('rutinas.corto', 'Muy corto para guardarlo. ¡La próxima vamos completos!')
            }
          />
        </Panel>
        <Boton texto={t('comun.listo', 'Listo')} clase="principal" alto={60} alTocar={alSalir} />
      </Pagina>
    )
  }

  const trabajo = paso?.tipo === 'trabajo'
  const color = paso?.tipo === 'pausa' ? c.recuperar : trabajo ? c.accion : c.degradado2[1]
  const grande = width >= 700 ? 180 : 120
  const etapa: Record<string, string> = {
    calentar: t('rutinas.calentar', 'Calienta'),
    trabajo: t('rutinas.trabajo', '¡Dale!'),
    pausa: t('rutinas.pausa', 'Descansa'),
    enfriar: t('rutinas.enfriar', 'Estira'),
  }
  return (
    <Pagina titulo={r.nombre} alVolver={{ texto: t('comun.salir', 'Salir'), ir: alSalir }}>
      <View
        style={{
          borderRadius: RADIO.panel,
          overflow: 'hidden',
          padding: 24,
          gap: 12,
          alignItems: 'center',
          backgroundColor: c.superficie,
        }}
      >
        {trabajo && <Degradado colores={c.degradado} opacidad={0.25} />}
        <Texto tam={22} peso="fuerte" color={color}>
          {paso ? etapa[paso.tipo] : ''}
        </Texto>
        <Texto tam={grande} peso="cifra" role="timer">
          {aReloj(Math.ceil(ahora?.resta ?? 0))}
        </Texto>
        <Mascota pose={corriendo ? (paso?.pose ?? 'hola') : 'hola'} tam={width >= 700 ? 180 : 130} />
        <Texto tam={30} peso="fuerte" style={{ textAlign: 'center' }}>
          {paso?.nombre}
        </Texto>
        <Texto tam={18} color={c.tinta2} style={{ textAlign: 'center' }}>
          {paso?.como}
        </Texto>
        {siguiente && (
          <Texto tam={16} color={c.tinta2}>
            {t('rutinas.sigue', 'Sigue: {n}', { n: siguiente.nombre })}
          </Texto>
        )}
      </View>
      <Barra
        parte={s / total}
        descripcion={t('rutinas.avance', 'Llevas {a} de {b}', { a: aReloj(s), b: aReloj(total) })}
      />
      <Texto color={c.tinta2} style={{ textAlign: 'center' }}>
        {`${aReloj(s)} / ${aReloj(total)}`}
      </Texto>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Boton
          texto={
            corriendo
              ? t('rutinas.pausar', 'Pausa')
              : s > 0
                ? t('rutinas.seguir', 'Seguir')
                : t('hoy.empezar', 'Empezar')
          }
          clase="principal"
          alto={72}
          tam={24}
          style={{ flex: 2 }}
          alTocar={() => {
            if (!inicio.current) inicio.current = new Date()
            anuncio.current = -1
            setCorriendo((x) => !x)
          }}
        />
        <Boton
          texto={t('rutinas.saltar', 'Saltar')}
          alto={72}
          style={{ flex: 1 }}
          inactivo={!ahora}
          alTocar={() => setS((x) => Math.min(total, x + (ahora?.resta ?? 0)))}
        />
      </View>
      {s > 0 && (
        <Boton texto={t('rutinas.terminar', 'Terminar y guardar')} clase="plano" alTocar={() => void terminar(s)} />
      )}
    </Pagina>
  )
}

export const PantallaRutina: React.FC<Comun & { id?: string }> = ({ id, ir, ajustes }) => {
  const [mia, setMia] = useState<Rutina | null | undefined>(id === 'mia' ? undefined : null)
  useEffect(() => {
    if (id === 'mia') void leerRutinaMia().then(setMia)
  }, [id])
  const r = id === 'mia' ? mia : RUTINAS.find((x) => x.id === id)
  const t = useT()
  if (id === 'mia' && mia === undefined) return null
  if (!r) {
    return (
      <Pagina
        titulo={t('rutinas.titulo', 'Sin cinta: en casa')}
        alVolver={{ texto: t('menu.planes', 'Planes'), ir: () => ir('planes') }}
      >
        <ListaRutinas ir={ir} />
      </Pagina>
    )
  }
  return <EnCurso rutina={r} voz={ajustes.voz} pesoKg={ajustes.pesoKg} alSalir={() => ir('planes')} />
}
