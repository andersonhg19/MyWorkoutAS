import React, { useState } from 'react'

import { View } from 'react-native'

import { Acordeon } from '@componentes/Acordeon'
import { Boton } from '@componentes/Boton'
import { Aviso, Campo, Contador, Opciones, Pagina, Panel } from '@componentes/Panel'
import { Texto } from '@componentes/Texto'
import { PREGUNTAS_DE_SALUD, conConsejos } from '@config'
import { useCuenta } from '@contextos/Cuenta'
import { useT } from '@contextos/Idioma'
import { aFecha } from '@logica/formato'
import { alVolver, perfilDeEntreno } from '@logica/miPlan'
import type { Perfil } from '@servicios/casa'
import { useColores } from '@tema'

import { CRIBADO, RespuestasCribado, evaluarCribado, ritmosIniciales, sinPreguntas } from '../planes'

const NUEVO: Omit<Perfil, 'nombre'> = {
  nacimiento: 1990,
  sexo: 'X',
  pesoKg: 70,
  alturaCm: 168,
  velMax: 8,
  inclMax: 8,
  diasSemana: 3,
  enTabla: true,
  entreno: { nivel: 'poco', objetivo: 'habito', minutos: 30, corre: false, cribado: {} },
}

const TROTE = 8
const MINUTOS_5K = 35
const aRitmo = (minutos: number) => Number((300 / minutos).toFixed(2))

const numero = (texto: string) => Number(texto.replace(',', '.'))

/** Al editar, cada parte va cerrada con su resumen; la primera vez, todo abierto. */
const Bloque: React.FC<React.PropsWithChildren<{ plegado: boolean; titulo: string; resumen: string }>> = ({
  plegado,
  titulo,
  resumen,
  children,
}) =>
  plegado ? (
    <Acordeon titulo={titulo} resumen={resumen}>
      {children}
    </Acordeon>
  ) : (
    <Panel titulo={titulo}>{children}</Panel>
  )

export const Datos: React.FC<{ alTerminar: () => void }> = ({ alTerminar }) => {
  const { perfil, activa, api, ponerPerfil } = useCuenta()
  const c = useColores()
  const t = useT()
  const [p, setP] = useState<Perfil>(() => perfil ?? { ...NUEVO, nombre: activa?.nombre ?? '' })
  const [textos, setTextos] = useState({
    nacimiento: perfil ? String(perfil.nacimiento) : '',
    peso: perfil ? String(perfil.pesoKg) : '',
    altura: perfil ? String(perfil.alturaCm) : '',
  })
  const [error, setError] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  /* Al editar, "Guardar" aparece solo si algo cambió: un botón menos a la vista. */
  const [inicial] = useState(() => JSON.stringify([p, textos]))
  const poner = (x: Partial<Perfil>) => setP((a) => ({ ...a, ...x }))
  const ponerEntreno = (x: Partial<Perfil['entreno']>) => setP((a) => ({ ...a, entreno: { ...a.entreno, ...x } }))
  const { cribado } = p.entreno
  const responder = (x: RespuestasCribado) => ponerEntreno({ cribado: { ...cribado, ...x } })
  const { corre, ritmoTrotar, ritmo5k } = p.entreno
  const base = ritmo5k ? 'cincoK' : ritmoTrotar ? 'trota' : 'nada'
  const { caminar } = ritmosIniciales(perfilDeEntreno({ ...p, nacimiento: numero(textos.nacimiento) || p.nacimiento }))
  const alerta = CRIBADO.some((q) => q.efecto !== 'base' && cribado[q.id])
  const [verSalud, setVerSalud] = useState(PREGUNTAS_DE_SALUD || alerta)
  const contestadas = !verSalud || CRIBADO.every((q) => cribado[q.id] !== undefined)
  const resultado = contestadas ? evaluarCribado(cribado) : null
  const pideVistoBueno = CRIBADO.some((q) => q.efecto === 'ambar' && cribado[q.id])

  const guardar = async () => {
    if (!api) return
    setError(null)
    const datos = {
      ...p,
      entreno: verSalud ? p.entreno : { ...p.entreno, cribado: sinPreguntas(p.entreno.nivel, cribado) },
      nacimiento: numero(textos.nacimiento),
      pesoKg: numero(textos.peso),
      alturaCm: numero(textos.altura),
    }
    if (![datos.nacimiento, datos.pesoKg, datos.alturaCm].every((n) => n > 0)) {
      setError(t('datos.faltan', 'Faltan el año de nacimiento, el peso o la altura.'))
      return
    }
    setGuardando(true)
    try {
      const { plan, casa, ...enviar } = datos
      const guardado = await api.guardarPerfil(enviar)
      /* Respondió otra vez las preguntas: se quita el freno que las pedía. */
      const vigente = plan && alVolver(plan, aFecha())
      if (vigente?.revisarSalud) ponerPerfil(await api.guardarPlan({ ...vigente, revisarSalud: false }))
      else ponerPerfil({ ...guardado, casa: guardado.casa ?? casa })
      alTerminar()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Algo falló')
    } finally {
      setGuardando(false)
    }
  }

  const objetivos = [
    ['peso', t('objetivo.peso', 'Bajar de peso')],
    ['habito', t('objetivo.habito', 'Crear el hábito')],
    ['resistencia', t('objetivo.resistencia', 'Aguantar más')],
    ['cinco_k', t('objetivo.cinco_k', 'Correr 5 km')],
    ['diez_k', t('objetivo.diez_k', 'Correr 10 km')],
    ['montana', t('objetivo.montana', 'Subir una montaña')],
    ['poco_tiempo', t('objetivo.poco_tiempo', 'Tengo poco tiempo')],
    ['vo2', t('objetivo.vo2', 'Mejorar mi capacidad')],
    ['mantener', t('objetivo.mantener', 'Mantenerme')],
  ] as const
  const dias = ([2, 3, 4, 5] as const).map((n) => [n, String(n)] as const)
  const minutos = [10, 15, 20, 30, 45, 60, 75, 90].map((n) => [n, `${n} min`] as const)
  const siNo = [
    [true, t('comun.si', 'Sí')],
    [false, t('comun.no', 'No')],
  ] as const
  return (
    <Pagina
      titulo={perfil ? t('datos.titulo', 'Mis datos y mi meta') : t('datos.nuevo', 'Cuéntanos de ti')}
      alVolver={{ texto: t('comun.volver', 'Volver'), ir: alTerminar }}
    >
      <Bloque
        plegado={!!perfil}
        titulo={t('datos.tu', 'Tú')}
        resumen={`${p.nombre} · ${textos.peso} kg · ${textos.altura} cm`}
      >
        <Campo
          rotulo={t('datos.nombre', 'Nombre')}
          value={p.nombre}
          onChangeText={(nombre) => poner({ nombre })}
          maxLength={60}
        />
        <Campo
          rotulo={t('datos.nacimiento', 'Año de nacimiento')}
          value={textos.nacimiento}
          onChangeText={(nacimiento) => setTextos({ ...textos, nacimiento })}
          inputMode="numeric"
          maxLength={4}
        />
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Campo
              rotulo={t('datos.peso', 'Peso (kg)')}
              value={textos.peso}
              onChangeText={(peso) => setTextos({ ...textos, peso })}
              inputMode="decimal"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Campo
              rotulo={t('datos.altura', 'Altura (cm)')}
              value={textos.altura}
              onChangeText={(altura) => setTextos({ ...textos, altura })}
              inputMode="numeric"
            />
          </View>
        </View>
        <Opciones
          rotulo={t('datos.sexo', 'Sexo')}
          valor={p.sexo}
          opciones={[
            ['F', t('datos.f', 'Femenino')],
            ['M', t('datos.m', 'Masculino')],
            ['X', t('datos.x', 'Prefiero no decirlo')],
          ]}
          alElegir={(sexo) => poner({ sexo })}
        />
        <Texto tam={15} color={c.tinta2}>
          {t('datos.privado', 'Solo lo ves tú. Sirve para calcular energía y elegir el plan.')}
        </Texto>
      </Bloque>

      <Bloque
        plegado={!!perfil}
        titulo={t('datos.meta', 'Tu meta')}
        resumen={`${objetivos.find(([x]) => x === p.entreno.objetivo)?.[1] ?? ''} · ${p.diasSemana} ${t('datos.dias_corto', 'días')} · ${p.entreno.minutos} min`}
      >
        <Opciones
          rotulo={t('datos.nivel', '¿Cuánto te mueves hoy?')}
          valor={p.entreno.nivel}
          opciones={[
            ['nada', t('nivel.nada', 'Casi nada')],
            ['poco', t('nivel.poco', 'Un poco')],
            ['regular', t('nivel.regular', 'Cada semana')],
            ['activo', t('nivel.activo', 'Bastante')],
          ]}
          alElegir={(nivel) => ponerEntreno({ nivel })}
        />
        <Opciones
          rotulo={t('datos.objetivo', '¿Qué buscas?')}
          valor={p.entreno.objetivo}
          opciones={objetivos}
          alElegir={(objetivo) => ponerEntreno({ objetivo })}
        />
        <Opciones
          rotulo={t('datos.dias', 'Días por semana')}
          valor={p.diasSemana}
          opciones={dias}
          alElegir={(diasSemana) => poner({ diasSemana })}
        />
        <Opciones
          rotulo={t('datos.minutos', 'Tiempo por sesión')}
          valor={p.entreno.minutos}
          opciones={minutos}
          alElegir={(x) => ponerEntreno({ minutos: x })}
        />
        <Opciones
          rotulo={t('datos.correr', '¿Quieres tramos corriendo?')}
          valor={p.entreno.corre}
          opciones={siNo}
          alElegir={(x) => ponerEntreno({ corre: x })}
        />
        {corre && (
          <Opciones
            rotulo={t('datos.base', '¿Cuánto corres hoy?')}
            valor={base}
            opciones={[
              ['nada', t('datos.base_nada', 'Todavía no corro')],
              ['trota', t('datos.base_trota', '20 minutos seguidos')],
              ['cincoK', t('datos.base_5k', '5 km o más')],
            ]}
            alElegir={(x) =>
              ponerEntreno({
                ritmoTrotar: x === 'nada' ? undefined : (ritmoTrotar ?? TROTE),
                ritmo5k: x === 'cincoK' ? (ritmo5k ?? aRitmo(MINUTOS_5K)) : undefined,
              })
            }
          />
        )}
        {corre && ritmoTrotar && (
          <Contador
            rotulo={t('datos.trote', 'Tu trote cómodo')}
            valor={ritmoTrotar}
            unidad="km/h"
            min={6}
            max={16}
            paso={0.5}
            alCambiar={(x) => ponerEntreno({ ritmoTrotar: x })}
          />
        )}
        {corre && ritmo5k && (
          <Contador
            rotulo={t('datos.cinco_k', 'Tu tiempo en 5 km')}
            valor={Math.round(300 / ritmo5k)}
            unidad="min"
            min={15}
            max={50}
            alCambiar={(x) => ponerEntreno({ ritmo5k: aRitmo(x) })}
          />
        )}
        {corre && Math.max(ritmo5k ?? 0, ritmoTrotar ?? 0) > p.velMax && (
          <Aviso
            texto={t(
              'datos.vel_baja',
              'Tu velocidad máxima, más abajo, es menor que tu ritmo. Súbela si te sientes bien.',
            )}
          />
        )}
        <Contador
          rotulo={t('datos.paso', 'Tu paso rápido al caminar')}
          valor={Number(caminar.toFixed(1))}
          unidad="km/h"
          min={2}
          max={6.5}
          paso={0.5}
          alCambiar={(x) => ponerEntreno({ ritmoCaminar: x })}
        />
        <Texto tam={15} color={c.tinta2}>
          {t('datos.paso_nota', 'Es el paso en el que puedes hablar, pero no cantar. Si no lo sabes, deja el que ves.')}
        </Texto>
        {perfil && (
          <Texto tam={15} color={c.tinta2}>
            {t('datos.lunes', 'Los días nuevos cuentan desde el próximo lunes.')}
          </Texto>
        )}
      </Bloque>

      <Bloque
        plegado={!!perfil}
        titulo={t('datos.limites', 'Tus límites en la cinta')}
        resumen={`${p.velMax} km/h · ${p.inclMax} %`}
      >
        <Contador
          rotulo={t('datos.velmax', 'Velocidad máxima')}
          valor={p.velMax}
          unidad="km/h"
          min={2}
          max={18}
          alCambiar={(velMax) => poner({ velMax })}
        />
        <Contador
          rotulo={t('datos.inclmax', 'Inclinación máxima')}
          valor={p.inclMax}
          unidad="%"
          min={0}
          max={15}
          alCambiar={(inclMax) => poner({ inclMax })}
        />
      </Bloque>

      {conConsejos() && !verSalud && (
        <Panel titulo={t('datos.salud_opcional', 'Salud (opcional)')}>
          <Texto tam={15} color={c.tinta2}>
            {t(
              'datos.salud_opcional_nota',
              'Damos por hecho que no tienes ninguna condición. Si tienes alguna, respóndelas y el plan se ajusta.',
            )}
          </Texto>
          <Boton texto={t('datos.salud_responder', 'Responder preguntas de salud')} alTocar={() => setVerSalud(true)} />
        </Panel>
      )}
      {verSalud && (
        <Panel titulo={t('datos.salud', 'Antes de empezar')}>
          <Texto tam={15} color={c.tinta2}>
            {t('datos.salud_nota', 'No es un diagnóstico: ayuda a decidir si conviene consultar primero.')}
          </Texto>
          {CRIBADO.map((q) => (
            <View key={q.id} style={{ gap: 8 }}>
              <Texto>{q.texto}</Texto>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {siNo.map(([v, texto]) => (
                  <Boton
                    key={texto}
                    texto={texto}
                    etiqueta={`${texto}: ${q.texto}`}
                    elegido={cribado[q.id] === v}
                    alto={48}
                    style={{ minWidth: 88 }}
                    alTocar={() => responder({ [q.id]: v })}
                  />
                ))}
              </View>
            </View>
          ))}
          {pideVistoBueno && (
            <Opciones
              rotulo={t('datos.visto', '¿Un profesional de la salud te autorizó a hacer ejercicio?')}
              valor={cribado.vistoBueno ?? false}
              opciones={siNo}
              alElegir={(vistoBueno) => responder({ vistoBueno })}
            />
          )}
          {resultado?.resultado === 'consulta' && (
            <Aviso
              texto={t('datos.consulta', 'Consulta antes de empezar un plan: {motivos}.', {
                motivos: resultado.motivos.join('; '),
              })}
            />
          )}
        </Panel>
      )}

      <Aviso texto={error} />
      {(!perfil || JSON.stringify([p, textos]) !== inicial) && (
        <Boton
          texto={guardando ? t('comun.guardando', 'Guardando…') : t('comun.guardar', 'Guardar')}
          clase="principal"
          alto={60}
          inactivo={guardando || !contestadas || !p.nombre.trim()}
          alTocar={() => void guardar()}
        />
      )}
      {!contestadas && (
        <Texto tam={15} color={c.tinta2}>
          {t('datos.contesta', 'Responde todas las preguntas de salud para guardar.')}
        </Texto>
      )}
    </Pagina>
  )
}
