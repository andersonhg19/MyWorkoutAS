import React, { useEffect, useState } from 'react'

import { View } from 'react-native'

import { duracionRutina, sugerida } from '@rutinas'

import { Cinta, hayBluetooth } from '@cinta'
import { Acordeon } from '@componentes/Acordeon'
import { AnillosDelDia } from '@componentes/AnillosDelDia'
import { grupoDePlan } from '@componentes/Arte'
import { Boton } from '@componentes/Boton'
import { Chips } from '@componentes/Chips'
import { FilaEntreno } from '@componentes/FilaEntreno'
import { Icono } from '@componentes/Icono'
import { Aviso, Fila, Pagina, Panel } from '@componentes/Panel'
import { Portada } from '@componentes/Portada'
import { Stop } from '@componentes/Stop'
import { Carrusel, Tarjeta } from '@componentes/Tarjeta'
import { Texto } from '@componentes/Texto'
import { conConsejos } from '@config'
import { useCuenta } from '@contextos/Cuenta'
import { useT } from '@contextos/Idioma'
import { useAncha } from '@hooks/useAncha'
import { useDatos } from '@hooks/useDatos'
import { puedeEmpezar } from '@hooks/usePuedeEmpezar'
import { escribir, leer } from '@logica/almacen'
import { LIMITES_VISTA, sueltasDe } from '@logica/entrenos'
import { aDiaLargo, aFecha } from '@logica/formato'
import { Meta, OPCIONES_META, TipoMeta, textoMeta } from '@logica/meta'
import { propuestaDe } from '@logica/propuesta'
import { aplanar, duracionDe } from '@sesion'
import { useColores } from '@tema'

import { planDe } from '../planes'
import { AyunoRapido } from './Ayuno'
import { CicloEnHoy } from './Ciclo'
import { PesoDeHoy } from './PesoDeHoy'
import { rutaSesion } from './SesionPlan'
import type { Comun } from './comun'
import { BloqueRacha, UsarProtector } from './hoy/Racha'

/** Los anillos del día salen solo si la persona se puso metas; sin ellas, Hoy queda más limpio. */
const MiDia: React.FC<{ ir: (r: string) => void }> = ({ ir }) => {
  const { perfil } = useCuenta()
  const { dato: s } = useDatos('semana', (api) => api.miSemana())
  const metas = perfil?.entreno.metas
  if (!s || !metas || !(metas.minutosDia || metas.kcalDia || metas.pasosDia || metas.kmDia)) return null
  return <AnillosDelDia metas={metas} hoy={s.hoy} alPonerMetas={() => ir('perfil/metas')} />
}

/** Cuánto sube o baja cada toque de − y +. */
const PASO_META: Record<TipoMeta, number> = { min: 5, km: 0.5, kcal: 50, pasos: 500 }
const TOPE_META: Record<TipoMeta, [number, number]> = {
  min: [5, 180],
  km: [0.5, 30],
  kcal: [50, 2000],
  pasos: [500, 40000],
}

/** Entreno libre: la persona elige la meta (tiempo, distancia, calorías o pasos) o va sin meta. */
const Libre: React.FC<{ alEmpezar: (meta?: Meta) => void; alCerrar: () => void }> = ({ alEmpezar, alCerrar }) => {
  const t = useT()
  const c = useColores()
  const { activa } = useCuenta()
  const clave = `mwas.cache.${activa?.userId ?? 0}.libre`
  const [ultima, setUltima] = useState<Meta | null>(null)
  useEffect(() => void leer<Meta>(clave).then(setUltima), [clave])
  const ir = (meta?: Meta) => {
    if (meta) void escribir(clave, meta)
    alEmpezar(meta)
  }
  const [tipo, setTipo] = useState<TipoMeta | 'nada'>('pasos')
  const [valor, setValor] = useState(OPCIONES_META.pasos[2])
  const nombres: Record<TipoMeta | 'nada', string> = {
    nada: t('meta.nada', 'Sin meta'),
    min: t('meta.min', 'Tiempo'),
    km: t('meta.km', 'Distancia'),
    kcal: t('meta.kcal', 'Calorías'),
    pasos: t('meta.pasos', 'Pasos'),
  }
  const elegirTipo = (x: TipoMeta | 'nada') => {
    setTipo(x)
    if (x !== 'nada') setValor(OPCIONES_META[x][2])
  }
  const mover = (signo: 1 | -1) => {
    if (tipo === 'nada') return
    const [min, max] = TOPE_META[tipo]
    setValor((v) => Math.min(max, Math.max(min, Math.round((v + signo * PASO_META[tipo]) * 10) / 10)))
  }
  return (
    <Panel titulo={t('cinta.libre', 'Entreno libre')}>
      {ultima && (
        <Boton
          icono="historial"
          texto={t('libre.repetir', 'Repetir el último: {m}', { m: textoMeta(ultima) })}
          alTocar={() => ir(ultima)}
        />
      )}
      <Chips
        rotulo={t('meta.cual', '¿Con qué meta?')}
        valor={tipo}
        opciones={(['pasos', 'kcal', 'km', 'min', 'nada'] as const).map((x) => [x, nombres[x]] as const)}
        alElegir={elegirTipo}
      />
      {tipo !== 'nada' && (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
            <Boton texto="−" etiqueta={t('meta.menos', 'Menos')} alto={56} tam={28} alTocar={() => mover(-1)} />
            <Texto tam="cifraM" peso="cifra" style={{ minWidth: 170, textAlign: 'center' }} role="status">
              {textoMeta({ tipo, valor })}
            </Texto>
            <Boton texto="+" etiqueta={t('meta.mas', 'Más')} alto={56} tam={28} alTocar={() => mover(1)} />
          </View>
          <Chips
            valor={valor}
            opciones={OPCIONES_META[tipo].map((v) => [v, textoMeta({ tipo, valor: v })] as const)}
            alElegir={setValor}
          />
        </>
      )}
      <Texto tam={14} color={c.tinta2}>
        {t('libre.nota', 'Tú manejas la velocidad y la inclinación. Te aviso al cumplir la meta.')}
      </Texto>
      <Boton
        texto={t('meta.empezar', 'Empezar entreno libre')}
        clase="principal"
        alto={60}
        alTocar={() => ir(tipo === 'nada' ? undefined : { tipo, valor })}
      />
      <Boton texto={t('comun.cancelar', 'Cancelar')} clase="plano" alTocar={alCerrar} />
    </Panel>
  )
}

/** Lo demás que se puede hacer hoy, en una fila que se desliza: no ocupa la pantalla. */
const OtraCosa: React.FC<Comun & { alLibre: () => void }> = ({ ir, alLibre }) => {
  const { perfil } = useCuenta()
  const t = useT()
  const hoy = (new Date().getDay() + 6) % 7
  const r = sugerida(perfil?.entreno.nivel ?? 'poco', hoy)
  return (
    <View style={{ gap: 10 }}>
      <Texto tam="destacado" peso="fuerte" nivel={2}>
        {t('hoy.otra_cosa', '¿Otra cosa hoy?')}
      </Texto>
      <Carrusel>
        <Tarjeta
          tipo="correr"
          ancho={210}
          alto={150}
          marca={t('libre.marca', 'Tú mandas')}
          titulo={t('cinta.libre', 'Entreno libre')}
          datos={[t('libre.metas', 'Pasos, kcal, km o tiempo')]}
          etiqueta={t('cinta.libre', 'Entreno libre')}
          alTocar={alLibre}
        />
        <Tarjeta
          tipo={r.categoria}
          ancho={210}
          alto={150}
          marca={t('hoy.sin_cinta_corto', 'Sin cinta')}
          titulo={r.nombre}
          datos={[`${Math.round(duracionRutina(r) / 60)} min`]}
          etiqueta={r.nombre}
          alTocar={() => ir(`rutina/${r.id}`)}
        />
        {perfil && (
          <Tarjeta
            tipo="fuerza"
            ancho={210}
            alto={150}
            marca={t('fuerza.marca', 'Programas')}
            titulo={t('fuerza.titulo_corto', 'Fuerza')}
            etiqueta={t('fuerza.hoy_etiqueta', 'Fuerza: programas guiados')}
            alTocar={() => ir('planes/fuerza')}
          />
        )}
        <Tarjeta
          tipo="cuesta"
          ancho={210}
          alto={150}
          marca={t('hoy.todo', 'Todo')}
          titulo={t('hoy.ver_todo', 'Ver planes y rutinas')}
          etiqueta={t('hoy.ver_todo', 'Ver planes y rutinas')}
          alTocar={() => ir('planes')}
        />
      </Carrusel>
    </View>
  )
}

/** Si la persona vinculó su reloj, puede empezar desde la muñeca. */
const DesdeElReloj: React.FC<{ conCinta: boolean }> = ({ conCinta }) => {
  const t = useT()
  const c = useColores()
  const { dato } = useDatos('reloj', (api) => api.reloj())
  if (!dato?.vinculado || !conCinta) return null
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <Icono nombre="reloj" color={c.recuperar} tam={22} />
      <Texto tam="nota" color={c.recuperar} style={{ flex: 1 }}>
        {t(
          'hoy.reloj_empieza',
          'También puedes empezar "Caminata en interior" en tu reloj: la cinta arranca sola y para cuando terminas.',
        )}
      </Texto>
    </View>
  )
}

const useAndando = (cinta: Cinta | null): boolean => {
  const [andando, setAndando] = useState(false)
  useEffect(() => {
    setAndando(!!cinta && cinta.ultima.velocidad > 0)
    return cinta?.alLeer((l) => setAndando(l.velocidad > 0))
  }, [cinta])
  return andando
}

/** Alguien la arrancó desde la máquina: el STOP es lo primero que se ve. */
const BandaAndando: React.FC<Comun> = ({ entrenando: e }) => {
  const t = useT()
  const andando = useAndando(e.cinta)
  const { cinta } = e
  if (!cinta || !andando) return null
  return (
    <Panel titulo={t('cinta.andando', 'La banda está andando')}>
      <Stop alto={88} deteniendo={false} quieta={false} alParar={() => void cinta.parar().catch(() => undefined)} />
      <Boton texto={t('cinta.libre', 'Entreno libre')} alTocar={() => void e.empezar(null)} />
    </Panel>
  )
}

/** Lo de conectar va al final y cerrado: «Empezar» ya conecta sola. */
const LaCinta: React.FC<Comun> = ({ entrenando: e }) => {
  const c = useColores()
  const t = useT()
  if (e.cinta) {
    return (
      <Acordeon
        titulo={t('cinta.titulo', 'Caminadora')}
        resumen={t('cinta.conectada', '{nombre} conectada', { nombre: e.cinta.nombre })}
      >
        {!e.cinta.controlable && (
          <Aviso texto={t('cinta.lectura', 'Esta cinta solo deja leer. Maneja la velocidad desde la máquina.')} />
        )}
        <DesdeElReloj conCinta />
        <Boton texto={t('cinta.desconectar', 'Desconectar')} alTocar={e.desconectar} />
      </Acordeon>
    )
  }
  return (
    <Acordeon
      titulo={t('cinta.opciones', 'Opciones de conexión')}
      resumen={
        hayBluetooth()
          ? t('cinta.sola', 'Se conecta sola al empezar')
          : t('cinta.otro_navegador', 'Abre la app en Chrome (Android) o Bluefy (iPhone)')
      }
    >
      {!hayBluetooth() && (
        <Aviso
          texto={t(
            'cinta.sin_bluetooth',
            'Este navegador no puede manejar la cinta. En iPhone, ábrela en Bluefy; en Android, en Chrome.',
          )}
        />
      )}
      {hayBluetooth() && (
        <Boton
          texto={e.conectando ? t('cinta.conectando', 'Conectando…') : t('cinta.conectar', 'Conectar cinta')}
          inactivo={e.conectando}
          alTocar={() => void e.conectar(false)}
        />
      )}
      {hayBluetooth() && (
        <Boton
          texto={t('cinta.todos', '¿No aparece? Ver todos los equipos')}
          clase="plano"
          inactivo={e.conectando}
          alTocar={() => void e.conectar(false, true)}
        />
      )}
      <Texto tam={14} color={c.tinta2}>
        {t('cinta.antes', 'Enciende la cinta, pon la llave de seguridad y cierra FitShow y StrideFree.')}
      </Texto>
      <Boton
        texto={t('cinta.probar', 'Probar sin cinta')}
        clase="plano"
        inactivo={e.conectando}
        alTocar={() => void e.conectar(true)}
      />
    </Acordeon>
  )
}

const Propuesta: React.FC<Comun> = (p) => {
  const { perfil, guardarPlan } = useCuenta()
  const { entrenando: e, ajustes, ir } = p
  const c = useColores()
  const t = useT()
  const [descanso, setDescanso] = useState(false)
  const puede = puedeEmpezar(e)

  const x = perfil && !descanso ? propuestaDe(perfil, ajustes, e.cinta?.limites, aFecha()) : null
  /* Lo que arranca la cinta si la persona empieza en el reloj: lo mismo que se ve aquí. */
  const paraElReloj = x?.tipo === 'sesion' ? x.sesion : null
  useEffect(() => e.ponerParaElReloj(paraElReloj))

  if (!perfil) {
    return (
      <Panel titulo={t('hoy.para_empezar', 'Entrenos para empezar')}>
        {sueltasDe(null, ajustes, e.cinta?.limites)
          .slice(0, 3)
          .map(({ entreno: x }) => (
            <FilaEntreno
              key={x.id}
              entreno={x}
              limites={e.cinta?.limites}
              topes={ajustes}
              accion={t('hoy.empezar_este', 'Empezar')}
              inactivo={!puede}
              alTocar={() => void e.empezar(x)}
            />
          ))}
      </Panel>
    )
  }
  if (!x) {
    return (
      <Panel titulo={t('hoy.descanso', 'Hoy descansas')}>
        <Texto>{t('hoy.descanso_texto', 'Descansar es parte del plan. No gasta nada.')}</Texto>
        <Fila texto={t('hoy.movilidad', 'Si te provoca: 10 min de movilidad')} alTocar={() => ir('rutina/R-MOV')} />
        <UsarProtector ir={ir} />
        <Boton texto={t('hoy.mejor_si', 'Mejor sí entreno')} clase="plano" alTocar={() => setDescanso(false)} />
      </Panel>
    )
  }
  if (x.tipo === 'consulta') {
    return (
      <Panel titulo={t('hoy.consulta', 'Primero, tu salud')}>
        <Texto>
          {t('hoy.consulta_texto', 'Por tus respuestas, conviene consultar antes de seguir un plan: {motivos}.', {
            motivos: x.motivos.join('; '),
          })}
        </Texto>
        <Boton texto={t('hoy.revisar', 'Revisar mis respuestas')} alTocar={() => ir('perfil/datos')} />
        <UsarProtector ir={ir} />
      </Panel>
    )
  }
  const otros = (
    <View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap' }}>
        <Boton texto={t('hoy.otro', 'Elegir otro')} clase="plano" tam={16} alto={48} alTocar={() => ir('planes')} />
        <Boton
          texto={t('hoy.descanso_boton', 'Hoy descanso')}
          clase="plano"
          tam={16}
          alto={48}
          alTocar={() => setDescanso(true)}
        />
      </View>
      <UsarProtector ir={ir} />
    </View>
  )
  if (x.tipo === 'sesion') {
    const plan = perfil.plan ? planDe(perfil.plan.id) : null
    const min = Math.round(duracionDe(aplanar(x.sesion, e.cinta?.limites ?? LIMITES_VISTA, ajustes).tramos) / 60)
    return (
      <View style={{ gap: 8 }}>
        <Portada
          grupo={plan ? grupoDePlan(plan) : 'caminar'}
          semilla={`${x.sesion.id}-${aFecha()}`}
          encima={aDiaLargo()}
          titulo={x.sesion.name}
          sub={[plan?.nombre, `${min} min`].filter(Boolean).join(' · ')}
          boton={e.conectando ? t('cinta.conectando', 'Conectando…') : t('hoy.empezar', 'Empezar')}
          inactivo={!puede}
          porque={
            e.conectando
              ? null
              : t('hoy.porque_no', 'Para empezar aquí, abre la app en Chrome (Android) o Bluefy (iPhone).')
          }
          alTocar={() => void e.empezar(x.sesion)}
        />
        {x.sesion.retoque?.rapido && (
          <Texto tam={15} color={c.accion}>
            {
              {
                cansado: t('hoy.ajuste_cansado', 'Ajustada para hoy: más suave'),
                corto: t('hoy.ajuste_corto', 'Ajustada para hoy: más corta'),
                duro: t('hoy.ajuste_duro', 'Ajustada para hoy: con más ganas'),
              }[x.sesion.retoque.rapido]
            }
          </Texto>
        )}
        <Boton
          texto={t('hoy.ver_sesion', 'Ver la sesión y ajustarla')}
          clase="normal"
          alTocar={() =>
            ir(rutaSesion(x.sesion.plan.id, x.sesion.plan.nivel, x.sesion.plan.semana, x.sesion.plan.sesion))
          }
        />
        {x.mensaje && <Texto color={c.tinta2}>{x.mensaje}</Texto>}
        {(conConsejos() ? x.sesion.avisos : []).map((m) => (
          <Texto key={m} tam={15} color={c.tinta2}>
            {m}
          </Texto>
        ))}
        {otros}
      </View>
    )
  }
  return (
    <Panel titulo={t('hoy.propongo', 'Hoy te propongo')}>
      {x.mensaje && <Texto>{x.mensaje}</Texto>}
      {x.tipo === 'recomendado' && (
        <>
          <Texto peso="fuerte">{t('hoy.tu_plan', 'Tu plan: {plan}', { plan: x.plan.nombre })}</Texto>
          {x.razones.map((r) => (
            <Texto key={r} color={c.tinta2}>
              {r}
            </Texto>
          ))}
          <Boton
            texto={t('hoy.seguir_plan', 'Seguir este plan')}
            clase="principal"
            alto={60}
            alTocar={() => void guardarPlan(x.nuevo)}
          />
        </>
      )}
      {otros}
    </Panel>
  )
}

export const Hoy: React.FC<Comun> = (p) => {
  const { activa, perfil, enLinea, pendientes, vencida } = useCuenta()
  const t = useT()
  const ancha = useAncha()
  const [libre, setLibre] = useState(false)
  const nuevo = activa && perfil === null && (
    <Panel titulo={t('hoy.hola', 'Hola, {nombre}', { nombre: activa.nombre })}>
      <Texto>{t('hoy.primero', 'Responde unas preguntas y te proponemos un plan a tu medida.')}</Texto>
      <Boton
        texto={t('datos.nuevo', 'Cuéntanos de ti')}
        clase="principal"
        alto={60}
        alTocar={() => p.ir('perfil/datos')}
      />
    </Panel>
  )
  const otra = libre ? (
    <Libre alEmpezar={(meta) => void p.entrenando.empezar(null, { meta })} alCerrar={() => setLibre(false)} />
  ) : (
    <OtraCosa {...p} alLibre={() => setLibre(true)} />
  )
  const ayuno = activa && <AyunoRapido ir={p.ir} />
  const contador = activa && perfil && (
    <>
      <BloqueRacha />
      <MiDia ir={p.ir} />
      <CicloEnHoy ir={p.ir} />
      <PesoDeHoy ir={p.ir} unidades={p.ajustes.unidades} />
    </>
  )
  return (
    <Pagina titulo={perfil ? t('menu.hoy', 'Hoy') : 'MyWorkoutAS'} ancho={ancha ? 1160 : 720}>
      <Aviso
        texto={
          activa && !enLinea ? t('comun.sin_red', 'Sin conexión con la casa. Puedes entrenar y ver lo guardado.') : null
        }
      />
      <Aviso
        texto={vencida ? t('hoy.vencida', 'Tu sesión venció. Entra otra vez para guardar en tu cuenta.') : null}
        accion={{ texto: t('entrar.entrar', 'Entrar'), alTocar: () => p.ir('entrar') }}
      />
      <Aviso
        tipo="info"
        texto={
          pendientes > 0 && activa && perfil === null
            ? t('hoy.pendientes_perfil', 'Tu entreno está a salvo aquí. Completa tu perfil y se guarda.')
            : pendientes > 0
              ? t('hoy.pendientes', 'Entrenos por subir: {n}. Suben solos al volver la conexión.', { n: pendientes })
              : null
        }
      />
      <Aviso tipo="error" texto={p.entrenando.error} />
      <BandaAndando {...p} />
      {/* Siempre en este orden: el ayuno, lo de hoy, el contador, lo demás y, al final, la conexión. */}
      {ancha ? (
        <View style={{ flexDirection: 'row', gap: 16, alignItems: 'flex-start' }}>
          <View style={{ flex: 1, gap: 16 }}>
            {ayuno}
            {nuevo}
            <Propuesta {...p} />
          </View>
          <View style={{ flex: 1, gap: 16 }}>
            {contador}
            {otra}
            <LaCinta {...p} />
          </View>
        </View>
      ) : (
        <>
          {ayuno}
          {nuevo}
          <Propuesta {...p} />
          {contador}
          {otra}
          <LaCinta {...p} />
        </>
      )}
    </Pagina>
  )
}
