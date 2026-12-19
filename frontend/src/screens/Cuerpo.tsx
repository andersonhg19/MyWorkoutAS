import React, { useCallback, useEffect, useMemo, useState } from 'react'

import { Image, View } from 'react-native'

import { Acordeon } from '@componentes/Acordeon'
import { Boton } from '@componentes/Boton'
import { Chips } from '@componentes/Chips'
import { Confirmar } from '@componentes/Confirmar'
import { FiguraCuerpo, Marca } from '@componentes/FiguraCuerpo'
import { Grafica } from '@componentes/Grafica'
import { Mascota } from '@componentes/Mascota'
import { Aviso, Barra, Campo, Opciones, Pagina, Panel } from '@componentes/Panel'
import { Texto } from '@componentes/Texto'
import { conConsejos } from '@config'
import { useCuenta } from '@contextos/Cuenta'
import { T, useT } from '@contextos/Idioma'
import { useDatos } from '@hooks/useDatos'
import { useGuardarPerfil } from '@hooks/useGuardarPerfil'
import {
  ClaveMedida,
  MEDIDAS,
  Medida,
  TramoImc,
  Unidades,
  cinturaEstatura,
  imc,
  largoA,
  largoDesde,
  leerNumero,
  pesoA,
  pesoDesde,
  pesoSano,
  primeraYUltima,
  ritmoSemanal,
  tramoImc,
  unidadLargo,
  unidadPeso,
  uno,
} from '@logica/cuerpo'
import { aDia, aFecha } from '@logica/formato'
import type { Foto, PoseFoto } from '@servicios/casa'
import { useColores } from '@tema'
import { elegirFoto } from '@utils/dispositivo'
import { mensajeDe } from '@utils/errores'

import { PantallaAyuno, TarjetaAyuno } from './Ayuno'
import { PantallaCiclo, TarjetaCiclo, usaCiclo } from './Ciclo'
import type { Comun } from './comun'

const nombreMedida = (t: T): Record<ClaveMedida, string> => ({
  cuelloCm: t('cuerpo.cuello', 'Cuello'),
  pechoCm: t('cuerpo.pecho', 'Pecho'),
  brazoCm: t('cuerpo.brazo', 'Brazo'),
  cinturaCm: t('cuerpo.cintura', 'Cintura'),
  caderaCm: t('cuerpo.cadera', 'Cadera'),
  musloCm: t('cuerpo.muslo', 'Muslo'),
  pantorrillaCm: t('cuerpo.pantorrilla', 'Pantorrilla'),
})

const nombreImc = (t: T): Record<TramoImc, string> => ({
  bajo: t('imc.bajo', 'bajo peso'),
  normal: t('imc.normal', 'peso saludable'),
  sobrepeso: t('imc.sobrepeso', 'sobrepeso'),
  obesidad1: t('imc.obesidad1', 'obesidad grado 1'),
  obesidad2: t('imc.obesidad2', 'obesidad grado 2'),
  obesidad3: t('imc.obesidad3', 'obesidad grado 3'),
})

const conSigno = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${uno(Math.abs(n))}`
const haceDias = (n: number) => aFecha(new Date(Date.now() - n * 86400000))

const Anotar: React.FC<{ u: Unidades; alGuardar: (m: Medida) => Promise<void> }> = ({ u, alGuardar }) => {
  const t = useT()
  const c = useColores()
  const nombres = nombreMedida(t)
  const [hace, setHace] = useState(0)
  const [peso, setPeso] = useState('')
  const [medidas, setMedidas] = useState<Partial<Record<ClaveMedida, string>>>({})
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [verMedidas, setVerMedidas] = useState(false)
  const pesoN = leerNumero(peso)
  const algo = pesoN !== null || Object.values(medidas).some((x) => x && leerNumero(x) !== null)
  const guardar = async () => {
    setError(null)
    setGuardando(true)
    const m: Medida = { fecha: haceDias(hace), pesoKg: pesoN === null ? null : pesoDesde(pesoN, u) }
    for (const k of MEDIDAS) {
      const v = leerNumero(medidas[k] ?? '')
      m[k] = v === null ? null : largoDesde(v, u)
    }
    try {
      await alGuardar(m)
      setPeso('')
      setMedidas({})
    } catch (e) {
      setError(mensajeDe(e))
    } finally {
      setGuardando(false)
    }
  }
  return (
    <View style={{ gap: 14 }}>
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
      <Campo
        rotulo={t('cuerpo.peso_en', 'Peso ({u})', { u: unidadPeso(u) })}
        value={peso}
        onChangeText={setPeso}
        keyboardType="decimal-pad"
        maxLength={6}
      />
      {conConsejos() && (
        <Texto tam={14} color={c.tinta2}>
          {t('cuerpo.consejo', 'Consejo: pésate en ayunas, después del baño y con poca ropa, siempre igual.')}
        </Texto>
      )}
      {verMedidas ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {MEDIDAS.map((k) => (
            <View key={k} style={{ flexBasis: 140, flexGrow: 1 }}>
              <Campo
                rotulo={`${nombres[k]} (${unidadLargo(u)})`}
                value={medidas[k] ?? ''}
                onChangeText={(x) => setMedidas((m) => ({ ...m, [k]: x }))}
                keyboardType="decimal-pad"
                maxLength={6}
              />
            </View>
          ))}
        </View>
      ) : (
        <Boton
          texto={t('cuerpo.medidas_tambien', 'Añadir medidas con cinta métrica')}
          clase="plano"
          alTocar={() => setVerMedidas(true)}
        />
      )}
      <Aviso texto={error} />
      <Boton
        texto={guardando ? t('comun.guardando', 'Guardando…') : t('comun.guardar', 'Guardar')}
        clase="principal"
        inactivo={!algo || guardando}
        alTocar={() => void guardar()}
      />
    </View>
  )
}

const POSES: PoseFoto[] = ['frente', 'lado', 'espalda']

const Fotos: React.FC = () => {
  const { api } = useCuenta()
  const t = useT()
  const c = useColores()
  const [lista, setLista] = useState<Foto[] | null>(null)
  const [vistas, setVistas] = useState<Record<string, string>>({})
  const [pose, setPose] = useState<PoseFoto>('frente')
  const [error, setError] = useState<string | null>(null)
  const [subiendo, setSubiendo] = useState(false)
  const [abiertas, setAbiertas] = useState(false)
  const falla = (e: unknown) => setError(mensajeDe(e))
  const cargar = useCallback(() => void api?.fotos().then(setLista, falla), [api])
  useEffect(cargar, [cargar])

  const deEsta = (lista ?? []).filter((f) => f.pose === pose)
  const antes = deEsta[0]
  const despues = deEsta.length > 1 ? deEsta[deEsta.length - 1] : undefined
  const ver = useCallback(
    (f?: Foto) => {
      if (!f || vistas[f.id] || !api) return
      void api.foto(f.id).then((x) => setVistas((v) => ({ ...v, [f.id]: `data:${x.tipo};base64,${x.datos}` })), falla)
    },
    [api, vistas],
  )
  useEffect(() => {
    if (!abiertas) return
    ver(antes)
    ver(despues)
  }, [abiertas, antes, despues, ver])

  const subir = async () => {
    setError(null)
    try {
      const datos = await elegirFoto()
      if (!datos || !api) return
      setSubiendo(true)
      await api.subirFoto({ fecha: aFecha(), pose, tipo: 'image/jpeg', datos })
      cargar()
      setAbiertas(true)
    } catch (e) {
      falla(e)
    } finally {
      setSubiendo(false)
    }
  }
  const nombresPose: Record<PoseFoto, string> = {
    frente: t('cuerpo.frente', 'Frente'),
    lado: t('cuerpo.lado', 'Lado'),
    espalda: t('cuerpo.espalda', 'Espalda'),
  }
  const marco = (f: Foto | undefined, rotulo: string) => (
    <View style={{ flex: 1, gap: 6 }}>
      <Texto peso="fuerte">{f ? `${rotulo} · ${aDia(f.fecha)}` : rotulo}</Texto>
      <View
        style={{
          aspectRatio: 3 / 4,
          borderRadius: 16,
          overflow: 'hidden',
          backgroundColor: c.hundido,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {f && vistas[f.id] ? (
          <Image
            source={{ uri: vistas[f.id] }}
            accessibilityLabel={`${rotulo}, ${aDia(f.fecha)}`}
            style={{ width: '100%', height: '100%' }}
            resizeMode="cover"
          />
        ) : (
          <Texto color={c.tinta2}>{f ? '…' : t('cuerpo.sin_foto', 'Sin foto')}</Texto>
        )}
      </View>
      {f && (
        <Confirmar
          texto={t('cuerpo.borrar_foto', 'Borrar')}
          etiqueta={t('cuerpo.borrar_foto_de', 'Borrar la foto de {d}', { d: aDia(f.fecha) })}
          pregunta={t('cuerpo.foto_seguro', 'La foto se borra para siempre.')}
          confirmar={t('cuerpo.si_borrar', 'Sí, borrar')}
          alto={44}
          alConfirmar={() => void api?.borrarFoto(f.id).then(cargar, falla)}
        />
      )}
    </View>
  )
  return (
    <View style={{ gap: 14 }}>
      <Texto tam={15} color={c.tinta2}>
        {t(
          'cuerpo.fotos_nota',
          'Solo tú las ves. Se guardan en el servidor de tu casa, reducidas y sin la ubicación de la cámara.',
        )}
      </Texto>
      <Opciones valor={pose} opciones={POSES.map((p) => [p, nombresPose[p]] as const)} alElegir={setPose} />
      {abiertas ? (
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {marco(antes, t('cuerpo.antes', 'Antes'))}
          {marco(despues, t('cuerpo.despues', 'Después'))}
        </View>
      ) : (
        lista !== null &&
        lista.length > 0 && (
          <Boton
            texto={t('cuerpo.ver_fotos', 'Ver mis fotos ({n})', { n: lista.length })}
            alTocar={() => setAbiertas(true)}
          />
        )
      )}
      <Aviso texto={error} />
      <Boton
        texto={subiendo ? t('cuerpo.subiendo', 'Subiendo…') : t('cuerpo.subir', 'Subir foto de hoy')}
        clase="principal"
        inactivo={subiendo}
        alTocar={() => void subir()}
      />
    </View>
  )
}

const MetaDePeso: React.FC<{ u: Unidades; actualKg?: number }> = ({ u, actualKg }) => {
  const { perfil, api } = useCuenta()
  const guardarPerfil = useGuardarPerfil()
  const t = useT()
  const [texto, setTexto] = useState('')
  const [error, setError] = useState<string | null>(null)
  if (!perfil) return null
  const metaKg = perfil.entreno.metaPesoKg
  const sano = pesoSano(perfil.alturaCm)
  const guardar = async () => {
    const v = leerNumero(texto)
    if (v === null || !api) return
    setError(null)
    try {
      await guardarPerfil({ entreno: { metaPesoKg: pesoDesde(v, u) } })
      setTexto('')
    } catch (e) {
      setError(mensajeDe(e))
    }
  }
  const falta = metaKg && actualKg ? actualKg - metaKg : null
  return (
    <Acordeon
      titulo={t('cuerpo.meta', 'Mi meta de peso')}
      resumen={metaKg ? `${uno(pesoA(metaKg, u))} ${unidadPeso(u)}` : t('cuerpo.sin_meta', 'Sin meta todavía')}
    >
      {metaKg ? (
        <Texto peso="fuerte">
          {falta && falta > 0
            ? t('cuerpo.meta_falta', 'Meta: {m} {u}. Te faltan {f} {u}.', {
                m: uno(pesoA(metaKg, u)),
                f: uno(pesoA(falta, u)),
                u: unidadPeso(u),
              })
            : t('cuerpo.meta_lograda', 'Meta: {m} {u}. ¡Lograda!', { m: uno(pesoA(metaKg, u)), u: unidadPeso(u) })}
        </Texto>
      ) : (
        conConsejos() && (
          <Texto>
            {t(
              'cuerpo.meta_sugerida',
              'Una meta realista para empezar: bajar el 5 % al 10 % de tu peso. Con tu estatura, el peso saludable llega hasta {s} {u}.',
              { s: uno(pesoA(sano, u)), u: unidadPeso(u) },
            )}
          </Texto>
        )
      )}
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
        <View style={{ flex: 1 }}>
          <Campo
            rotulo={t('cuerpo.nueva_meta', 'Nueva meta ({u})', { u: unidadPeso(u) })}
            value={texto}
            onChangeText={setTexto}
            keyboardType="decimal-pad"
            maxLength={6}
          />
        </View>
        <Boton
          texto={t('comun.guardar', 'Guardar')}
          inactivo={leerNumero(texto) === null}
          alTocar={() => void guardar()}
        />
      </View>
      <Aviso texto={error} />
    </Acordeon>
  )
}

type Seccion = 'medidas' | 'fotos' | 'registro'

const CuerpoInicio: React.FC<Comun> = ({ ajustes, alAjustar, ir }) => {
  const { api, perfil, sincronizar } = useCuenta()
  const t = useT()
  const c = useColores()
  const u = ajustes.unidades ?? 'metrico'
  const [medidas, setMedidas] = useState<Medida[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [historial, setHistorial] = useState(false)
  const [anotar, setAnotar] = useState(false)
  const [seccion, setSeccion] = useState<Seccion>('medidas')
  const falla = (e: unknown) => setError(mensajeDe(e))
  const cargar = useCallback(() => void api?.medidas().then(setMedidas, falla), [api])
  const ayunos = useDatos('ayunos', (a) => a.ayunos())
  useEffect(cargar, [cargar])

  const nombres = nombreMedida(t)
  const peso = useMemo(() => (medidas ? primeraYUltima(medidas, 'pesoKg') : null), [medidas])
  const actualKg = peso?.ultima ?? perfil?.pesoKg
  const ritmo = medidas ? ritmoSemanal(medidas) : null
  const indice = actualKg && perfil ? imc(actualKg, perfil.alturaCm) : null
  const cintura = medidas ? primeraYUltima(medidas, 'cinturaCm') : null

  const marcas: Marca[] = MEDIDAS.map((k) => {
    const x = medidas ? primeraYUltima(medidas, k) : null
    if (!x) return { clave: k, nombre: nombres[k] }
    const d = x.ultima - x.primera
    return {
      clave: k,
      nombre: nombres[k],
      valor: `${uno(largoA(x.ultima, u))} ${unidadLargo(u)}`,
      cambio: Math.abs(d) >= 0.1 ? `${conSigno(largoA(d, u))} ${unidadLargo(u)}` : undefined,
      sentido: d < -0.05 ? 'baja' : d > 0.05 ? 'sube' : 'igual',
    }
  })

  const bajo = peso && peso.ultima < peso.primera - 0.05
  const guardar = async (m: Medida) => {
    if (!api) return
    await api.guardarMedida(m)
    cargar()
    if (m.pesoKg) await sincronizar()
  }

  if (!perfil) {
    return (
      <Pagina titulo={t('menu.cuerpo', 'Mi cuerpo')}>
        {api && <TarjetaAyuno ir={ir} activo={ayunos.dato?.activo} alto={132} />}
        <Panel>
          <Texto>{t('cuerpo.sin_perfil', 'Primero cuéntanos de ti en Perfil para seguir tu progreso.')}</Texto>
        </Panel>
      </Pagina>
    )
  }

  const metaKg = perfil.entreno.metaPesoKg
  const conPeso = medidas?.filter((m) => m.pesoKg) ?? []
  const secciones: [Seccion, string][] = [
    ['medidas', t('cuerpo.medidas', 'Mis medidas')],
    ['fotos', t('cuerpo.fotos', 'Antes y después')],
  ]
  if (medidas?.length) secciones.push(['registro', t('cuerpo.registro', 'Registro')])

  return (
    <Pagina titulo={t('menu.cuerpo', 'Mi cuerpo')}>
      <Aviso texto={error} />
      <Panel destacado>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
            <Dato
              rotulo={t('cuerpo.peso', 'Peso')}
              valor={actualKg ? `${uno(pesoA(actualKg, u))} ${unidadPeso(u)}` : '—'}
            />
            {peso && (
              <Dato
                rotulo={t('cuerpo.desde', 'Desde el {d}', { d: aDia(peso.desde) })}
                valor={`${conSigno(pesoA(peso.ultima - peso.primera, u))} ${unidadPeso(u)}`}
                color={peso.ultima <= peso.primera ? c.recuperar : c.accion}
              />
            )}
            {ritmo !== null && (
              <Dato
                rotulo={t('cuerpo.ritmo', 'Por semana')}
                valor={`${conSigno(pesoA(ritmo, u))} ${unidadPeso(u)}`}
                color={ritmo <= 0 ? c.recuperar : c.accion}
              />
            )}
            {indice !== null && <Dato rotulo={t('cuerpo.imc', 'IMC')} valor={indice.toFixed(1)} />}
          </View>
          {bajo && peso && <Mascota pose="celebra" tam={72} />}
        </View>
        {bajo && peso && (
          <Texto peso="fuerte" color={c.recuperar}>
            {t('coco.bajaste', '¡Has bajado {k} {u}! Cada paso cuenta.', {
              k: uno(pesoA(peso.primera - peso.ultima, u)),
              u: unidadPeso(u),
            })}
          </Texto>
        )}
        {metaKg && actualKg ? (
          <Barra
            parte={peso ? (peso.primera - actualKg) / Math.max(0.1, peso.primera - metaKg) : 0}
            descripcion={t('cuerpo.meta_barra', 'Camino a tu meta de {m} {u}', {
              m: uno(pesoA(metaKg, u)),
              u: unidadPeso(u),
            })}
          />
        ) : null}
        {conPeso.length > 1 && (
          <Grafica
            puntos={conPeso.map((m) => ({ fecha: m.fecha, valor: pesoA(m.pesoKg!, u) }))}
            unidad={unidadPeso(u)}
            meta={metaKg ? Math.round(pesoA(metaKg, u)) : undefined}
            descripcion={t('cuerpo.grafica', 'Evolución del peso')}
          />
        )}
        {conConsejos() && indice !== null && (
          <Texto tam={15} color={c.tinta2}>
            {t('cuerpo.imc_nota', 'IMC de {imc}: {tramo}. Es una guía: no distingue grasa de músculo.', {
              imc: indice.toFixed(1),
              tramo: nombreImc(t)[tramoImc(indice)],
            })}
          </Texto>
        )}
        {conConsejos() && ritmo !== null && ritmo < -1.2 && (
          <Texto tam={15} color={c.aviso}>
            {t(
              'cuerpo.muy_rapido',
              'Estás bajando más de 1 kg por semana. Más lento se mantiene mejor: come suficiente proteína.',
            )}
          </Texto>
        )}
        {conConsejos() && cintura && (
          <Texto tam={15} color={c.tinta2}>
            {t('cuerpo.cintura_nota', 'Cintura entre estatura: {r}. Por debajo de 0,5 es la zona de menor riesgo.', {
              r: cinturaEstatura(cintura.ultima, perfil.alturaCm).toFixed(2),
            })}
          </Texto>
        )}
        {anotar ? (
          <Anotar
            u={u}
            alGuardar={async (m) => {
              await guardar(m)
              setAnotar(false)
            }}
          />
        ) : (
          <Boton
            texto={t('cuerpo.anotar', 'Anotar peso y medidas')}
            clase="principal"
            alto={56}
            alTocar={() => setAnotar(true)}
          />
        )}
      </Panel>
      {api && <TarjetaAyuno ir={ir} activo={ayunos.dato?.activo} alto={132} />}
      {api && usaCiclo(perfil.sexo) && <TarjetaCiclo ir={ir} />}
      <Chips valor={seccion} opciones={secciones} alElegir={setSeccion} />
      <Panel>
        {seccion === 'medidas' && (
          <FiguraCuerpo marcas={marcas} descripcion={t('cuerpo.figura', 'Figura con tus medidas y su cambio')} />
        )}
        {seccion === 'fotos' && <Fotos />}
        {seccion === 'registro' && medidas && (
          <>
            {(historial ? [...medidas].reverse() : [...medidas].reverse().slice(0, 5)).map((m) => (
              <View key={m.fecha} style={{ gap: 4, paddingVertical: 4 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 }}>
                  <Texto peso="fuerte" style={{ flex: 1 }}>
                    {aDia(m.fecha)}
                  </Texto>
                  <Texto color={c.tinta2}>
                    {[
                      m.pesoKg ? `${uno(pesoA(m.pesoKg, u))} ${unidadPeso(u)}` : null,
                      m.cinturaCm ? `${t('cuerpo.cintura', 'Cintura')} ${uno(largoA(m.cinturaCm, u))}` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Texto>
                </View>
                <Confirmar
                  texto={t('comun.borrar', 'Borrar')}
                  etiqueta={t('cuerpo.borrar_dia', 'Borrar el {d}', { d: aDia(m.fecha) })}
                  pregunta={t('cuerpo.medida_seguro', 'Se borran las medidas de ese día.')}
                  confirmar={t('cuerpo.si_borrar', 'Sí, borrar')}
                  alto={40}
                  alConfirmar={() => void api?.borrarMedida(m.fecha).then(cargar, falla)}
                />
              </View>
            ))}
            {!historial && medidas.length > 5 && (
              <Boton texto={t('cuerpo.ver_todo', 'Ver todo')} clase="plano" alTocar={() => setHistorial(true)} />
            )}
          </>
        )}
      </Panel>
      <MetaDePeso u={u} actualKg={actualKg} />
      <Acordeon titulo={t('cuerpo.unidades', 'Unidades')} resumen={u === 'imperial' ? 'lb · in' : 'kg · cm'}>
        <Opciones
          valor={u}
          opciones={[
            ['metrico', 'kg · cm'],
            ['imperial', 'lb · in'],
          ]}
          alElegir={(unidades) => alAjustar({ unidades })}
        />
      </Acordeon>
    </Pagina>
  )
}

const Dato: React.FC<{ rotulo: string; valor: string; color?: string }> = ({ rotulo, valor, color }) => {
  const c = useColores()
  return (
    <View style={{ minWidth: 120, gap: 2 }}>
      <Texto tam={14} color={c.tinta2}>
        {rotulo}
      </Texto>
      <Texto tam={28} peso="cifra" color={color ?? c.tinta}>
        {valor}
      </Texto>
    </View>
  )
}

export const Cuerpo: React.FC<Comun & { sub?: string }> = ({ sub, ...p }) =>
  sub === 'ayuno' ? <PantallaAyuno {...p} /> : sub === 'ciclo' ? <PantallaCiclo {...p} /> : <CuerpoInicio {...p} />
