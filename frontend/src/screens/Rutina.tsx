import React, { useEffect, useRef, useState } from 'react'

import { View, useWindowDimensions } from 'react-native'

import { Categoria, RUTINAS, Rutina, duracionRutina, kcalRutina, pasoEn } from '@rutinas'

import { Anillo } from '@componentes/Anillo'
import { Aparecer } from '@componentes/Aparecer'
import { Boton } from '@componentes/Boton'
import { Degradado } from '@componentes/Degradado'
import { LineaPasos } from '@componentes/LineaPasos'
import { Mascota } from '@componentes/Mascota'
import { Movimiento } from '@componentes/Movimiento'
import { Pagina, Panel } from '@componentes/Panel'
import { Carrusel, Tarjeta } from '@componentes/Tarjeta'
import { Texto } from '@componentes/Texto'
import { useCuenta } from '@contextos/Cuenta'
import { useT } from '@contextos/Idioma'
import { guardarSesion } from '@logica/almacen'
import { aReloj, uuid } from '@logica/formato'
import { RADIO, useColores } from '@tema'
import { decir, mantenerPantalla, pitar } from '@utils/dispositivo'

import type { Comun } from './comun'

/** Lo mínimo para que cuente como entreno. */
const MINIMO_S = 60

const NOMBRE_CATEGORIA: Record<Categoria, string> = {
  tabata: 'Tabata',
  fuerza: 'Fuerza',
  cardio: 'Cardio',
  movilidad: 'Movilidad',
}

export const ListaRutinas: React.FC<{ ir: (r: string) => void; pesoKg?: number }> = ({ ir, pesoKg }) => {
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
              ...(pesoKg ? [`≈ ${Math.round(kcalRutina(r, pesoKg))} kcal`] : []),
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

export const usePasar = (corriendo: boolean, alPasar: (dt: number) => void) => {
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

export const EnCurso: React.FC<{
  rutina: Rutina
  voz: boolean
  pesoKg: number
  alSalir: () => void
  /** Para programas: se llama con lo que la persona dijo, después de guardar. */
  alConfirmar?: (hecha: 'si' | 'parte' | 'no') => void
}> = ({ rutina: r, voz, pesoKg, alSalir, alConfirmar }) => {
  const { activa, subir } = useCuenta()
  const t = useT()
  const c = useColores()
  const { width } = useWindowDimensions()
  const total = duracionRutina(r)
  const [s, setS] = useState(0)
  const [corriendo, setCorriendo] = useState(false)
  /* Al acabar no se guarda nada hasta que la persona diga si la hizo: la app no puede medirlo. */
  const [fin, setFin] = useState<{ segundos: number; kcal: number; hecha?: 'si' | 'parte' | 'no' } | null>(null)
  const inicio = useRef<Date | null>(null)
  /* Lo saltado no se hizo: no cuenta como minutos ni calorías. */
  const saltado = useRef(0)
  const anuncio = useRef(-1)
  const pitido = useRef(-1)

  useEffect(() => (corriendo ? mantenerPantalla() : undefined), [corriendo])
  usePasar(corriendo && !fin, (dt) => setS((x) => Math.min(total, x + dt)))

  const ahora = pasoEn(r, s)
  const paso = ahora ? r.pasos[ahora.n] : undefined
  const siguiente = ahora ? r.pasos[ahora.n + 1] : undefined

  const terminar = async (hasta: number) => {
    setCorriendo(false)
    const segundos = Math.max(0, Math.round(hasta - saltado.current))
    const kcal = kcalRutina(r, pesoKg, segundos)
    setFin({ segundos, kcal })
    if (voz) decir(t('rutinas.fin_voz', '¡Terminaste! ¿La hiciste?'))
  }

  const confirmar = async (hecha: 'si' | 'parte' | 'no') => {
    if (!fin) return
    /* "Una parte" cuenta la mitad: mejor quedarse corto que inflar minutos que no se hicieron. */
    const parte = hecha === 'si' ? 1 : hecha === 'parte' ? 0.5 : 0
    const segundos = Math.round(fin.segundos * parte)
    const kcal = Math.round(fin.kcal * parte)
    setFin({ segundos, kcal, hecha })
    alConfirmar?.(segundos < MINIMO_S ? 'no' : hecha)
    if (hecha === 'no' || segundos < MINIMO_S || !inicio.current) return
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

  if (fin && !fin.hecha && fin.segundos >= MINIMO_S) {
    return (
      <Pagina titulo={r.nombre} alVolver={{ texto: t('comun.volver', 'Volver'), ir: alSalir }}>
        <Panel destacado>
          <Mascota
            pose="hola"
            tam={130}
            dice={t('rutinas.pregunta', 'Yo no te puedo ver desde aquí: ¿hiciste la rutina?')}
          />
        </Panel>
        <Boton
          texto={t('rutinas.si', 'Sí, completa')}
          clase="principal"
          alto={60}
          alTocar={() => void confirmar('si')}
        />
        <Boton texto={t('rutinas.parte', 'Hice una parte')} alto={56} alTocar={() => void confirmar('parte')} />
        <Boton texto={t('rutinas.no', 'No la hice')} clase="plano" alTocar={() => void confirmar('no')} />
      </Pagina>
    )
  }

  if (fin) {
    const guardada = fin.hecha !== 'no' && fin.segundos >= MINIMO_S
    return (
      <Pagina titulo={r.nombre} alVolver={{ texto: t('comun.volver', 'Volver'), ir: alSalir }}>
        <Panel destacado>
          <Mascota
            pose={guardada ? 'celebra' : 'hola'}
            tam={140}
            dice={
              guardada
                ? t('rutinas.bien', '¡Lo hiciste! {m} min y unas {k} kcal. Ya cuenta para tu racha.', {
                    m: Math.round(fin.segundos / 60),
                    k: fin.kcal,
                  })
                : fin.hecha === 'no'
                  ? t('rutinas.no_hecha', 'Sin problema, no la guardo. Otro día la hacemos juntos.')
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
  const ancho = Math.min(width, 720)
  const figura = Math.min(ancho - 64, width >= 700 ? 340 : 280)
  const resta = Math.ceil(ahora?.resta ?? 0)
  const largo = paso?.seg ?? 1
  const etapa: Record<string, string> = {
    calentar: t('rutinas.calentar', 'Calienta'),
    trabajo: t('rutinas.trabajo', '¡Dale!'),
    pausa: t('rutinas.pausa', 'Descansa'),
    enfriar: t('rutinas.enfriar', 'Estira'),
  }
  const n = ahora?.n ?? 0
  const ejercicios = r.pasos.filter((x) => x.tipo === 'trabajo').length
  const hechos = r.pasos.slice(0, n).filter((x) => x.tipo === 'trabajo').length + (trabajo ? 1 : 0)
  const Cifra = ({ valor, rotulo }: { valor: string; rotulo: string }) => (
    <View style={{ flex: 1, alignItems: 'center' }} accessibilityLabel={`${rotulo}: ${valor}`}>
      <Texto tam={22} peso="cifra">
        {valor}
      </Texto>
      <Texto tam={12} color={c.tinta2} style={{ textTransform: 'uppercase', letterSpacing: 1 }}>
        {rotulo}
      </Texto>
    </View>
  )
  return (
    <Pagina titulo={r.nombre} alVolver={{ texto: t('comun.salir', 'Salir'), ir: alSalir }}>
      <LineaPasos tramos={r.pasos} segundos={s} />
      <View
        style={{
          borderRadius: RADIO.panel,
          overflow: 'hidden',
          padding: 20,
          gap: 12,
          alignItems: 'center',
          backgroundColor: c.superficie,
          borderWidth: 1,
          borderColor: c.linea,
        }}
      >
        <Degradado colores={trabajo ? c.degradado : c.degradado2} opacidad={trabajo ? 0.22 : 0.12} />
        <View style={{ flexDirection: 'row', alignSelf: 'stretch', justifyContent: 'space-between' }}>
          <View
            style={{
              paddingHorizontal: 12,
              paddingVertical: 4,
              borderRadius: RADIO.pastilla,
              backgroundColor: c.hundido,
            }}
          >
            <Texto tam={15} peso="fuerte" color={color}>
              {paso ? etapa[paso.tipo] : ''}
            </Texto>
          </View>
          {ejercicios > 0 && (
            <Texto tam={15} color={c.tinta2}>
              {t('rutinas.ejercicio_n', 'Ejercicio {a} de {b}', { a: Math.max(1, hechos), b: ejercicios })}
            </Texto>
          )}
        </View>
        <Aparecer key={`f${n}`} desde={20}>
          <Movimiento nombre={paso?.tipo === 'pausa' ? '' : (paso?.nombre ?? '')} tam={figura} quieto={!corriendo} />
        </Aparecer>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, alignSelf: 'stretch' }}>
          <Anillo
            parte={ahora ? 1 - ahora.resta / largo : 0}
            tam={width >= 700 ? 150 : 118}
            grosor={12}
            colores={trabajo ? c.degradado : paso?.tipo === 'pausa' ? [c.recuperar, c.recuperar] : c.degradado2}
            descripcion={t('rutinas.quedan', 'Quedan {s} segundos', { s: resta })}
          >
            <Texto tam={width >= 700 ? 44 : 36} peso="cifra" role="timer">
              {aReloj(resta)}
            </Texto>
          </Anillo>
          <Aparecer key={`t${n}`} tras={60} style={{ flex: 1, gap: 4 }}>
            <Texto tam={width >= 700 ? 30 : 24} peso="fuerte">
              {paso?.nombre}
            </Texto>
            <Texto tam={16} color={c.tinta2}>
              {paso?.como}
            </Texto>
          </Aparecer>
        </View>
      </View>
      {siguiente && (
        <Aparecer key={`s${n}`} tras={120}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              padding: 10,
              borderRadius: RADIO.panel,
              backgroundColor: c.superficie,
              borderWidth: 1,
              borderColor: c.linea,
            }}
          >
            <Movimiento nombre={siguiente.tipo === 'pausa' ? '' : siguiente.nombre} tam={64} quieto />
            <View style={{ flex: 1 }}>
              <Texto tam={12} color={c.tinta2} style={{ textTransform: 'uppercase', letterSpacing: 1 }}>
                {t('rutinas.siguiente', 'Siguiente')}
              </Texto>
              <Texto peso="fuerte">{t('rutinas.sigue', 'Sigue: {n}', { n: siguiente.nombre })}</Texto>
            </View>
            <Texto tam={18} peso="cifra" color={c.tinta2}>
              {aReloj(siguiente.seg)}
            </Texto>
          </View>
        </Aparecer>
      )}
      <View style={{ flexDirection: 'row', paddingVertical: 4 }}>
        <Cifra valor={aReloj(s)} rotulo={t('rutinas.llevas', 'Llevas')} />
        <Cifra valor={aReloj(Math.max(0, total - s))} rotulo={t('rutinas.faltan', 'Faltan')} />
        <Cifra valor={String(Math.round(kcalRutina(r, pesoKg, s)))} rotulo="kcal" />
      </View>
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
          alTocar={() => {
            const resta = Math.min(total - s, ahora?.resta ?? 0)
            saltado.current += resta
            setS((x) => Math.min(total, x + resta))
          }}
        />
      </View>
      {s > 0 && (
        <Boton texto={t('rutinas.terminar', 'Terminar y guardar')} clase="plano" alTocar={() => void terminar(s)} />
      )}
    </Pagina>
  )
}

export const PantallaRutina: React.FC<Comun & { id?: string }> = ({ id, ir, ajustes }) => {
  const r = RUTINAS.find((x) => x.id === id)
  const t = useT()
  if (!r) {
    return (
      <Pagina
        titulo={t('rutinas.titulo', 'Sin cinta: en casa')}
        alVolver={{ texto: t('menu.planes', 'Planes'), ir: () => ir('planes') }}
      >
        <ListaRutinas ir={ir} pesoKg={ajustes.pesoKg} />
      </Pagina>
    )
  }
  return <EnCurso rutina={r} voz={ajustes.voz} pesoKg={ajustes.pesoKg} alSalir={() => ir('planes')} />
}
