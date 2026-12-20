import React, { useCallback, useEffect, useMemo, useState } from 'react'

import { View } from 'react-native'

import { Boton } from '@componentes/Boton'
import { Cargando } from '@componentes/Cargando'
import { Confirmar } from '@componentes/Confirmar'
import { Aviso, Contador, Fila, Opciones, Pagina, Panel } from '@componentes/Panel'
import { Silueta } from '@componentes/Silueta'
import { Texto } from '@componentes/Texto'
import { Vacio } from '@componentes/Vacio'
import { useCuenta } from '@contextos/Cuenta'
import { useT } from '@contextos/Idioma'
import { useAccion } from '@hooks/useAccion'
import { SesionGuardada, leerSesiones } from '@logica/almacen'
import { aDia, aKm, aReloj, uuid } from '@logica/formato'
import { guardarManual } from '@logica/manual'
import type { SesionServidor } from '@servicios/casa'
import { vo2 } from '@sesion'
import { mensajeDe } from '@utils/errores'

import type { Volver } from './CintaYPulso'

const Detalle: React.FC<Volver & { id: string; alBorrar: () => void }> = ({ id, volver, alBorrar }) => {
  const { api } = useCuenta()
  const t = useT()
  const [s, setS] = useState<SesionServidor | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { hacer, ocupado, falla: noBorro } = useAccion()
  const falla = (e: unknown) => setError(mensajeDe(e))
  useEffect(() => void api?.sesion(id).then(setS, falla), [api, id])
  const escalones = useMemo(() => (s?.muestras ?? []).map((m) => ({ s: m.s, esfuerzo: vo2(m.v, m.i) })), [s])
  if (!s) {
    return (
      <Pagina titulo={t('perfil.historial', 'Historial')} alVolver={volver}>
        {!error && <Cargando />}
        <Aviso tipo="error" texto={error} />
      </Pagina>
    )
  }
  const datos: [string, string][] = [
    [t('resumen.tiempo', 'Tiempo'), aReloj(s.segundos)],
    [t('resumen.distancia', 'Distancia'), `${aKm(s.distanciaM)} km`],
    [t('resumen.desnivel', 'Desnivel'), `${s.desnivelM} m`],
  ]
  if (s.pulsoMedio) datos.push([t('resumen.pulso', 'Pulso medio'), String(s.pulsoMedio)])
  return (
    <Pagina titulo={s.nombre} alVolver={volver}>
      <Texto>{aDia(s.dia)}</Texto>
      {escalones.length > 1 && (
        <Silueta
          escalones={escalones}
          total={Math.max(1, s.segundos)}
          alto={140}
          descripcion={`Perfil de ${s.nombre}`}
        />
      )}
      <Panel>
        {datos.map(([k, v]) => (
          <Fila key={k} texto={k} detalle={v} />
        ))}
      </Panel>
      <Aviso tipo="error" texto={noBorro ?? error} />
      <Confirmar
        texto={t('historial.borrar', 'Borrar este entreno')}
        pregunta={t('historial.borrar_seguro', 'Se borra del historial y deja de contar para tu racha.')}
        confirmar={t('historial.seguro', 'Sí, borrarlo')}
        inactivo={ocupado}
        alConfirmar={() => void hacer(() => api?.borrarSesion(id), alBorrar)}
      />
    </Pagina>
  )
}

const AMano: React.FC<{ alGuardar: () => Promise<void>; alCerrar: () => void }> = ({ alGuardar, alCerrar }) => {
  const { activa } = useCuenta()
  const t = useT()
  const [minutos, setMinutos] = useState(30)
  const [km, setKm] = useState(2.5)
  const [hace, setHace] = useState(0)
  /* Un solo id por formulario: un doble toque guarda lo mismo dos veces, no dos entrenos. */
  const [id] = useState(uuid)
  const { hacer, ocupado, falla } = useAccion()
  const guardar = () => {
    const fin = new Date(Date.now() - hace * 86400000)
    void hacer(
      () =>
        guardarManual({
          id,
          inicio: new Date(fin.getTime() - minutos * 60000),
          fin,
          nombre: t('historial.fuera', 'Entreno a mano'),
          segundos: minutos * 60,
          distanciaM: Math.round(km * 1000),
          usuario: activa?.userId,
        }),
      alGuardar,
    )
  }
  return (
    <Panel titulo={t('historial.a_mano', 'Apuntar a mano')}>
      <Texto>{t('historial.a_mano_nota', 'Cuenta para tu racha, no para la tabla del grupo.')}</Texto>
      <Opciones
        rotulo={t('historial.cuando', '¿Cuándo?')}
        valor={hace}
        opciones={[
          [0, t('historial.hoy', 'Hoy')],
          [1, t('historial.ayer', 'Ayer')],
          [2, t('historial.antier', 'Hace 2 días')],
        ]}
        alElegir={setHace}
      />
      <Contador
        rotulo={t('resumen.tiempo', 'Tiempo')}
        valor={minutos}
        unidad="min"
        min={5}
        max={240}
        paso={5}
        alCambiar={setMinutos}
      />
      <Contador
        rotulo={t('resumen.distancia', 'Distancia')}
        valor={km}
        unidad="km"
        min={0}
        max={60}
        paso={0.5}
        alCambiar={setKm}
      />
      <Boton texto={t('comun.guardar', 'Guardar')} clase="principal" inactivo={ocupado} alTocar={guardar} />
      <Aviso tipo="error" texto={falla} />
      <Boton texto={t('comun.cancelar', 'Cancelar')} clase="plano" alTocar={alCerrar} />
    </Panel>
  )
}

export const Historial: React.FC<Volver & { id?: string; ir: (r: string) => void }> = ({ id, ir, volver }) => {
  const { api, activa, sincronizar } = useCuenta()
  const t = useT()
  const [filas, setFilas] = useState<SesionServidor[]>([])
  const [paginas, setPaginas] = useState({ vistas: 0, total: 1 })
  const [aqui, setAqui] = useState<SesionGuardada[]>([])
  const [error, setError] = useState<string | null>(null)
  const [apuntando, setApuntando] = useState(false)

  const traer = useCallback(
    async (n: number) => {
      if (!api) return
      const mias = (await leerSesiones()).filter((s) => s.usuario === activa?.userId && s.estado !== 'subida')
      setAqui(mias)
      try {
        const p = await api.historial(n)
        setFilas((x) => (n === 0 ? p.content : [...x, ...p.content]))
        setPaginas({ vistas: n + 1, total: p.totalPages })
        setError(null)
      } catch (e) {
        setError(mensajeDe(e))
      }
    },
    [api, activa?.userId],
  )
  useEffect(() => void traer(0), [traer])

  if (id) {
    return (
      <Detalle
        id={id}
        volver={{ texto: t('perfil.historial', 'Historial'), ir: () => ir('perfil/historial') }}
        alBorrar={() => {
          void traer(0)
          ir('perfil/historial')
        }}
      />
    )
  }
  const vacio = filas.length === 0 && aqui.length === 0 && paginas.vistas > 0
  return (
    <Pagina titulo={t('perfil.historial', 'Historial')} alVolver={volver}>
      <Aviso
        tipo="error"
        texto={error}
        accion={{ texto: t('comun.reintentar', 'Reintentar'), alTocar: () => void traer(0) }}
      />
      {paginas.vistas === 0 && !error && <Cargando filas={3} />}
      {vacio && (
        <Panel>
          <Vacio
            pose="corre"
            titulo={t('historial.vacio', 'Aquí quedarán tus recorridos.')}
            texto={t(
              'historial.vacio_texto',
              'Se guardan solos al terminar. El primero puede ser hoy, aunque sea corto.',
            )}
            accion={{ texto: t('historial.vacio_ir', 'Ver qué toca hoy'), alTocar: () => ir('hoy') }}
          />
        </Panel>
      )}
      {aqui.length > 0 && (
        <Panel titulo={t('historial.aqui', 'Solo en este dispositivo')}>
          {aqui.map((s) => (
            <Fila
              key={s.id}
              texto={`${aDia(s.inicio)}. ${s.nombre}`}
              detalle={
                s.estado === 'rechazada'
                  ? t(
                      'historial.rechazada_mas',
                      'No se pudo subir: tiene más de 30 días o un dato que el servidor no acepta',
                    )
                  : t('historial.por_subir', 'Por subir')
              }
            />
          ))}
        </Panel>
      )}
      {filas.length > 0 && (
        <Panel>
          {filas.map((s) => (
            <Fila
              key={s.id}
              texto={`${aDia(s.dia)}. ${s.nombre}`}
              detalle={`${aReloj(s.segundos)}, ${aKm(s.distanciaM)} km`}
              alTocar={() => ir(`perfil/historial/${s.id}`)}
            />
          ))}
          {paginas.vistas < paginas.total && (
            <Boton texto={t('historial.mas', 'Ver más')} clase="plano" alTocar={() => void traer(paginas.vistas)} />
          )}
        </Panel>
      )}
      <View>
        {apuntando ? (
          <AMano
            alCerrar={() => setApuntando(false)}
            alGuardar={async () => {
              setApuntando(false)
              await sincronizar()
              await traer(0)
            }}
          />
        ) : (
          <Boton texto={t('historial.a_mano', 'Apuntar a mano')} alTocar={() => setApuntando(true)} />
        )}
      </View>
    </Pagina>
  )
}
