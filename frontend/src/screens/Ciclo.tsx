/* Mi ciclo: anotar la regla y cómo se siente, sin predicciones de fertilidad. Los días difíciles, Hoy ofrece algo
   suave con un toque (se ajusta por síntomas, no por fase: ver logica/ciclo.ts). Solo lo ve su dueña. */
import React, { useEffect, useState } from 'react'

import { View } from 'react-native'

import { Boton } from '@componentes/Boton'
import { Mascota } from '@componentes/Mascota'
import { Aviso, Fila, Opciones, Pagina, Panel } from '@componentes/Panel'
import { Tarjeta } from '@componentes/Tarjeta'
import { Texto } from '@componentes/Texto'
import { useCuenta } from '@contextos/Cuenta'
import { useT } from '@contextos/Idioma'
import { useDatos } from '@hooks/useDatos'
import { NOMBRE_SINTOMA, pideSuave, resumenDelCiclo } from '@logica/ciclo'
import { aDia, aFecha } from '@logica/formato'
import type { DiaDeCiclo, Sintoma } from '@servicios/casa'
import { RADIO, useColores } from '@tema'
import { mensajeDe } from '@utils/errores'

import type { Comun } from './comun'

const REGLA: [DiaDeCiclo['regla'], string][] = [
  [0, 'No'],
  [1, 'Leve'],
  [2, 'Media'],
  [3, 'Abundante'],
]
const ENERGIA: [number, string][] = [
  [1, 'Muy baja'],
  [2, 'Baja'],
  [3, 'Normal'],
  [4, 'Buena'],
  [5, 'Muy buena'],
]

/** Se ofrece a quien no es "M": quien no lo necesite, no lo abre. */
export const usaCiclo = (sexo: string | undefined) => sexo === 'F' || sexo === 'X'

export const TarjetaCiclo: React.FC<{ ir: (r: string) => void }> = ({ ir }) => {
  const t = useT()
  const { dato } = useDatos('ciclo', (a) => a.diasDeCiclo())
  const r = resumenDelCiclo(dato ?? [], aFecha())
  return (
    <Tarjeta
      tipo="caminar"
      marca={t('ciclo.marca', 'Mi ciclo')}
      titulo={
        r.diaDelCiclo === null
          ? t('ciclo.anota', 'Anota tu ciclo')
          : t('ciclo.dia_n', 'Día {n} de tu ciclo', { n: r.diaDelCiclo })
      }
      sub={t('ciclo.sub', 'Regla, síntomas y energía. Los días difíciles te propongo algo suave.')}
      etiqueta={t('ciclo.marca', 'Mi ciclo')}
      alto={132}
      alTocar={() => ir('cuerpo/ciclo')}
    />
  )
}

/** En Hoy, solo si lo anotado hoy pide bajar la intensidad. */
export const CicloEnHoy: React.FC<{ ir: (r: string) => void }> = ({ ir }) => {
  const { perfil } = useCuenta()
  return usaCiclo(perfil?.sexo) ? <SuaveSiHaceFalta ir={ir} /> : null
}

const SuaveSiHaceFalta: React.FC<{ ir: (r: string) => void }> = ({ ir }) => {
  const t = useT()
  const c = useColores()
  const { dato } = useDatos('ciclo', (a) => a.diasDeCiclo())
  const [cerrado, setCerrado] = useState(false)
  const hoy = dato?.find((d) => d.fecha === aFecha())
  if (cerrado || !pideSuave(hoy) || !hoy) return null
  const sintomas = hoy.sintomas.map((s) => NOMBRE_SINTOMA[s].toLowerCase())
  return (
    <View style={{ borderRadius: RADIO.panel, padding: 16, gap: 12, backgroundColor: c.superficie }}>
      <Mascota
        pose="descansa"
        tam={96}
        dice={
          sintomas.length
            ? t('ciclo.hoy_sintomas', 'Hoy anotaste {s}. ¿Algo suave? Moverse un poco suele aliviar, sin forzar.', {
                s: sintomas.join(', '),
              })
            : t('ciclo.hoy_suave', 'Hoy tienes poca energía. ¿Algo suave? Moverse un poco suele aliviar, sin forzar.')
        }
      />
      <Boton texto={t('ciclo.movilidad', 'Movilidad y estiramiento')} alTocar={() => ir('rutina/R-MOV')} />
      <Boton texto={t('ciclo.descanso', 'Sí, hoy descanso')} clase="plano" alTocar={() => setCerrado(true)} />
    </View>
  )
}

export const PantallaCiclo: React.FC<Comun> = ({ ir, ajustes }) => {
  const t = useT()
  const c = useColores()
  const { api } = useCuenta()
  const { dato, recargar } = useDatos('ciclo', (a) => a.diasDeCiclo())
  const hoy = aFecha()
  const deHoy = dato?.find((d) => d.fecha === hoy)
  const [regla, setRegla] = useState<DiaDeCiclo['regla']>(0)
  const [sintomas, setSintomas] = useState<Sintoma[]>([])
  const [energia, setEnergia] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [guardado, setGuardado] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [aBorrar, setABorrar] = useState<string | null>(null)

  useEffect(() => {
    if (!deHoy) return
    setRegla(deHoy.regla)
    setSintomas(deHoy.sintomas)
    setEnergia(deHoy.energia)
  }, [deHoy])

  const volver = { texto: t('menu.cuerpo', 'Mi cuerpo'), ir: () => ir('cuerpo') }
  if (!api) return null
  const r = resumenDelCiclo(dato ?? [], hoy)

  const guardar = async () => {
    if (ocupado) return
    setError(null)
    setOcupado(true)
    try {
      await api.guardarDiaDeCiclo({
        fecha: hoy,
        regla,
        sintomas,
        energia: energia as DiaDeCiclo['energia'],
      })
      setGuardado(true)
      recargar()
    } catch (e) {
      setError(mensajeDe(e))
    } finally {
      setOcupado(false)
    }
  }
  const borrar = async (fecha: string) => {
    setError(null)
    try {
      await api.borrarDiaDeCiclo(fecha)
      setABorrar(null)
      recargar()
    } catch (e) {
      setError(mensajeDe(e))
    }
  }
  const alternar = (s: Sintoma) => {
    setGuardado(false)
    setSintomas((x) => (x.includes(s) ? x.filter((y) => y !== s) : [...x, s]))
  }

  return (
    <Pagina titulo={t('ciclo.titulo', 'Mi ciclo')} alVolver={volver}>
      <Aviso texto={error} />
      <Panel destacado>
        <Mascota
          pose="hola"
          tam={100}
          dice={
            r.diaDelCiclo === null
              ? t('ciclo.chada_nuevo', 'Anota el primer día de tu regla y cómo te sientes. Solo tú lo ves.')
              : r.promedio
                ? t('ciclo.chada_dia', 'Día {n} de tu ciclo. Tus ciclos duran unos {p} días.', {
                    n: r.diaDelCiclo,
                    p: r.promedio,
                  })
                : t('ciclo.chada_dia1', 'Día {n} de tu ciclo.', { n: r.diaDelCiclo })
          }
        />
      </Panel>
      {r.avisos.map((a) => (
        <Aviso key={a} texto={a} />
      ))}
      <Panel titulo={t('ciclo.hoy', 'Hoy, {d}', { d: aDia(hoy, ajustes.idioma) })}>
        <Opciones
          rotulo={t('ciclo.regla', '¿Tienes la regla?')}
          valor={regla}
          opciones={REGLA.map(([v, x]) => [v, t(`ciclo.regla_${v}`, x)] as const)}
          alElegir={(v) => {
            setGuardado(false)
            setRegla(v)
          }}
        />
        <Opciones
          rotulo={t('ciclo.sintomas', '¿Cómo te sientes? (toca los que tengas)')}
          valor={sintomas}
          opciones={(Object.keys(NOMBRE_SINTOMA) as Sintoma[]).map((s) => [s, NOMBRE_SINTOMA[s]] as const)}
          alElegir={alternar}
        />
        <Opciones
          rotulo={t('ciclo.energia', 'Tu energía')}
          valor={energia ?? undefined}
          opciones={ENERGIA.map(([v, x]) => [v, t(`ciclo.energia_${v}`, x)] as const)}
          alElegir={(v) => {
            setGuardado(false)
            setEnergia(v === energia ? null : v)
          }}
        />
        <Boton
          texto={guardado ? t('ciclo.guardado', 'Guardado') : t('ciclo.guardar', 'Guardar hoy')}
          clase="principal"
          inactivo={ocupado}
          alTocar={() => void guardar()}
        />
        <Texto tam={14} color={c.tinta2}>
          {t(
            'ciclo.nota',
            'Los estudios no muestran que haya que entrenar distinto según la fase. Lo que importa es cómo te sientes: si un día duele o no hay energía, algo suave también cuenta.',
          )}
        </Texto>
      </Panel>
      {!!dato?.length && (
        <Panel titulo={t('ciclo.registro', 'Lo anotado')}>
          {[...dato]
            .reverse()
            .slice(0, 30)
            .map((d) => (
              <Fila
                key={d.fecha}
                texto={aDia(d.fecha, ajustes.idioma)}
                detalle={[
                  d.regla ? REGLA[d.regla][1] : null,
                  ...d.sintomas.map((s) => NOMBRE_SINTOMA[s]),
                  d.energia ? `${t('ciclo.energia_corta', 'energía')} ${d.energia}/5` : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
                alTocar={() => setABorrar(d.fecha)}
              />
            ))}
          {aBorrar ? (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Boton
                texto={t('ciclo.borrar_dia', 'Borrar el {d}', { d: aDia(aBorrar, ajustes.idioma) })}
                alTocar={() => void borrar(aBorrar)}
              />
              <Boton texto={t('comun.cancelar', 'Cancelar')} clase="plano" alTocar={() => setABorrar(null)} />
            </View>
          ) : (
            <Texto tam={13} color={c.tinta2}>
              {t('ciclo.borrar_nota', 'Toca un día si quieres borrarlo.')}
            </Texto>
          )}
        </Panel>
      )}
    </Pagina>
  )
}
