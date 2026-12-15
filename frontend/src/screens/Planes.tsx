import React, { useEffect, useMemo, useState } from 'react'

import { View } from 'react-native'

import { hayBluetooth } from '@cinta'
import { Boton } from '@componentes/Boton'
import { FilaEntreno } from '@componentes/FilaEntreno'
import { Aviso, Fila, Opciones, Pagina, Panel } from '@componentes/Panel'
import { Texto } from '@componentes/Texto'
import { useCuenta } from '@contextos/Cuenta'
import { useT } from '@contextos/Idioma'
import { guardarImportado, leerImportados, quitarImportado } from '@logica/almacen'
import { ENTRENOS } from '@logica/entrenos'
import { aFecha } from '@logica/formato'
import { importarEntreno } from '@logica/importar'
import { empezarPlan, perfilDeEntreno } from '@logica/miPlan'
import { limitesDeUso, topeDeSalud } from '@logica/propuesta'
import type { Entreno } from '@sesion'
import { useColores } from '@tema'
import { elegirArchivo } from '@utils/dispositivo'

import {
  IdPlan,
  PLANES,
  PerfilDeEntreno,
  evaluarCribado,
  planDe,
  recomendarPlan,
  ritmosIniciales,
  sesionDelPlan,
  sesionesDeLaSemana,
} from '../planes'
import type { Comun } from './comun'

/** Para mirar planes sin haber llenado los datos. */
const PERSONA_MEDIA: PerfilDeEntreno = {
  edad: 35,
  sexo: 'X',
  pesoKg: 70,
  alturaCm: 168,
  nivel: 'poco',
  objetivo: 'habito',
  diasPorSemana: 3,
  minutosPorSesion: 30,
  correPermitido: true,
  betabloqueante: false,
  embarazo: false,
}

const Detalle: React.FC<Comun & { id: IdPlan }> = ({ id, entrenando: e, ajustes, ir }) => {
  const { perfil, guardarPlan } = useCuenta()
  const c = useColores()
  const t = useT()
  const plan = planDe(id)
  const actual = perfil?.plan?.id === id && !perfil.plan.terminado ? perfil.plan : null
  const [semana, setSemana] = useState(actual?.semana ?? 1)
  const persona = useMemo(() => (perfil ? perfilDeEntreno(perfil) : PERSONA_MEDIA), [perfil])
  const cribado = perfil ? evaluarCribado(perfil.entreno.cribado) : null
  const recomendacion = perfil && cribado ? recomendarPlan(persona, cribado) : null
  const apto = recomendacion?.planId === id || !!recomendacion?.alternativas.includes(id)
  const limites = limitesDeUso(ajustes, e.cinta?.limites)
  const sesiones = sesionesDeLaSemana(id, semana, persona.diasPorSemana)
  const puede = !e.conectando && (!!e.cinta || hayBluetooth()) && cribado?.resultado !== 'consulta'
  const sesionDe = (n: number) =>
    sesionDelPlan(id, semana, n, persona, limites, {
      maxMinutos: perfil ? persona.minutosPorSesion : undefined,
      topeZona: perfil ? topeDeSalud(perfil) : undefined,
    })
  return (
    <Pagina titulo={plan.nombre} alVolver={{ texto: t('menu.planes', 'Planes'), ir: () => ir('planes') }}>
      <Panel>
        <Texto>{plan.paraQuien}</Texto>
        <Texto>{plan.queEsperar}</Texto>
        <Texto color={c.tinta2}>
          {t('planes.duracion', '{semanas} semanas, {sesiones} sesiones por semana', {
            semanas: plan.semanas,
            sesiones: plan.sesionesPorSemana,
          })}
        </Texto>
        {plan.requiereRevision && (
          <Texto tam={15} color={c.aviso}>
            {t(
              'planes.revision',
              'Plan exigente: falta que lo revise un profesional del ejercicio. Escucha tu cuerpo.',
            )}
          </Texto>
        )}
        {perfil && !actual && !apto && (
          <Aviso texto={t('planes.no_apto', 'Por tus respuestas, este plan no es el indicado para ti ahora.')} />
        )}
        {actual ? (
          <Boton
            texto={t('planes.dejar', 'Dejar este plan')}
            clase="plano"
            alTocar={() => void guardarPlan(null).then(() => ir('planes'))}
          />
        ) : (
          perfil &&
          apto && (
            <Boton
              texto={t('hoy.seguir_plan', 'Seguir este plan')}
              clase="principal"
              alto={60}
              alTocar={() => void guardarPlan(empezarPlan(id, aFecha())).then(() => ir('hoy'))}
            />
          )
        )}
      </Panel>
      <Opciones
        rotulo={t('planes.semana', 'Semana')}
        valor={semana}
        opciones={Array.from({ length: plan.semanas }, (_, n) => [n + 1, String(n + 1)] as const)}
        alElegir={setSemana}
      />
      <Panel>
        {!perfil && (
          <Texto tam={15} color={c.tinta2}>
            {t('planes.ejemplo', 'Ejemplo para una persona media. Con tus datos se ajusta a ti.')}
          </Texto>
        )}
        {sesiones.map((s) => (
          <FilaEntreno
            key={s.sesion}
            entreno={sesionDe(s.sesion)}
            limites={e.cinta?.limites}
            topes={ajustes}
            accion={t('hoy.elegir', 'Elegir')}
            inactivo={!puede}
            alTocar={perfil ? () => void e.empezar(sesionDe(s.sesion)) : undefined}
          />
        ))}
      </Panel>
    </Pagina>
  )
}

export const Planes: React.FC<Comun & { id?: string }> = (p) => {
  const { id, entrenando: e, ajustes, ir } = p
  const { perfil } = useCuenta()
  const c = useColores()
  const t = useT()
  const [filtro, setFiltro] = useState<'todos' | 'caminar' | 'correr'>('todos')
  const [importados, setImportados] = useState<Entreno[]>([])
  const [error, setError] = useState<string | null>(null)
  useEffect(() => void leerImportados().then(setImportados), [])

  const elegido = PLANES.find((x) => x.id === id)
  if (elegido) return <Detalle {...p} id={elegido.id} key={elegido.id} />

  const importar = async () => {
    setError(null)
    try {
      const archivo = await elegirArchivo('.zwo,.xml,.json')
      if (!archivo) return
      const umbral = ritmosIniciales(perfil ? perfilDeEntreno(perfil) : PERSONA_MEDIA).cincoK ?? 8
      setImportados(await guardarImportado(importarEntreno(archivo.nombre, archivo.texto, umbral)))
    } catch (x) {
      setError(x instanceof Error ? x.message : 'No pudimos leer ese archivo')
    }
  }
  const miPlan = perfil?.plan && !perfil.plan.terminado ? perfil.plan : null
  const puede = !e.conectando && (!!e.cinta || hayBluetooth())
  const sueltos = [...importados, ...ENTRENOS]
  return (
    <Pagina titulo={t('menu.planes', 'Planes')}>
      {miPlan && (
        <Panel titulo={t('planes.sigues', 'Sigues con')}>
          <Fila
            texto={planDe(miPlan.id).nombre}
            detalle={t('planes.punto', 'Semana {s}, {h} hechas', { s: miPlan.semana, h: miPlan.hechas.length })}
            alTocar={() => ir(`planes/${miPlan.id}`)}
          />
        </Panel>
      )}
      <Opciones
        valor={filtro}
        opciones={[
          ['todos', t('planes.todos', 'Todos')],
          ['caminar', t('planes.caminar', 'Caminar')],
          ['correr', t('planes.correr', 'Correr')],
        ]}
        alElegir={setFiltro}
      />
      <Panel>
        {PLANES.filter((x) => filtro === 'todos' || x.usaCarrera === (filtro === 'correr')).map((x) => (
          <View key={x.id}>
            <Fila
              texto={x.nombre}
              detalle={t('planes.semanas', '{n} semanas', { n: x.semanas })}
              alTocar={() => ir(`planes/${x.id}`)}
            />
            <Texto tam={15} color={c.tinta2}>
              {x.paraQuien}
            </Texto>
          </View>
        ))}
      </Panel>
      <Panel titulo={t('planes.sueltos', 'Entrenos sueltos')}>
        <Boton texto={t('planes.importar', 'Importar de Zwift o QZ')} alTocar={() => void importar()} />
        <Aviso texto={error} />
        {sueltos.map((x) => (
          <FilaEntreno
            key={x.id}
            entreno={x}
            limites={e.cinta?.limites}
            topes={ajustes}
            accion={t('hoy.elegir', 'Elegir')}
            inactivo={!puede}
            alTocar={() => void e.empezar(x)}
            alQuitar={importados.includes(x) ? () => void quitarImportado(x.id).then(setImportados) : undefined}
          />
        ))}
      </Panel>
    </Pagina>
  )
}
