import React, { useEffect, useRef, useState } from 'react'

import { Linking, View } from 'react-native'

import { Boton } from '@componentes/Boton'
import { Degradado } from '@componentes/Degradado'
import { Aviso, Pagina, Panel } from '@componentes/Panel'
import { Texto } from '@componentes/Texto'
import { useCuenta } from '@contextos/Cuenta'
import { useT } from '@contextos/Idioma'
import { useDatos } from '@hooks/useDatos'
import { aDia, aHora } from '@logica/formato'
import type { Reloj as Estado } from '@servicios/casa'
import { RADIO, useColores } from '@tema'
import { copiar } from '@utils/dispositivo'

import type { Volver } from './CintaYPulso'

const CADA_MS = 3000
const INTENTOS = 20
/** Para la prueba con el reloj: tiempo de sobra para ponerse el reloj y elegir el entreno. */
const ESPERA_RELOJ = 60

type Prueba = 'no' | 'esperando' | 'bien' | 'solo_aviso' | 'sin_aviso'
type Paso = 'no' | 'inicio' | 'fin' | 'listo' | 'tarde'

/** Manda un aviso de prueba y espera a que el Atajo conteste (camino avanzado: la tablet arranca el reloj). */
const useComprobar = (alCambiar: () => Promise<void>) => {
  const { api } = useCuenta()
  const [prueba, setPrueba] = useState<Prueba>('no')
  const vivo = useRef(true)
  useEffect(() => {
    vivo.current = true
    return () => void (vivo.current = false)
  }, [])
  const comprobar = async () => {
    if (!api) return
    setPrueba('esperando')
    try {
      const antes = (await api.reloj()).ultimoArranque
      if (!(await api.empezarReloj('prueba'))) return setPrueba('sin_aviso')
      for (let n = 0; n < INTENTOS && vivo.current; n += 1) {
        await new Promise((r) => setTimeout(r, CADA_MS))
        if ((await api.reloj()).ultimoArranque !== antes) {
          setPrueba('bien')
          return await alCambiar()
        }
      }
      if (vivo.current) setPrueba('solo_aviso')
    } catch {
      setPrueba('sin_aviso')
    }
  }
  return { prueba, comprobar }
}

/**
 * La prueba que importa: la persona empieza y termina un entreno en su reloj y la web ve llegar los dos avisos.
 * No manda nada: solo mira cuándo cambian la hora de arranque y la de fin.
 */
const useEnVivo = (alCambiar: () => Promise<void>) => {
  const { api } = useCuenta()
  const [paso, setPaso] = useState<Paso>('no')
  const [segundos, setSegundos] = useState(0)
  const vivo = useRef(true)
  useEffect(() => {
    vivo.current = true
    return () => void (vivo.current = false)
  }, [])
  const esperar = async (campo: 'ultimoArranque' | 'ultimoFin', antes: string | null | undefined) => {
    for (let n = 0; n < ESPERA_RELOJ && vivo.current; n += 1) {
      setSegundos(n * (CADA_MS / 1000))
      await new Promise((r) => setTimeout(r, CADA_MS))
      const ahora = (await api!.reloj())[campo]
      if (ahora && ahora !== antes) return true
    }
    return false
  }
  const probar = async () => {
    if (!api) return
    try {
      const antes = await api.reloj()
      setPaso('inicio')
      if (!(await esperar('ultimoArranque', antes.ultimoArranque))) return vivo.current && setPaso('tarde')
      setPaso('fin')
      if (!(await esperar('ultimoFin', antes.ultimoFin))) return vivo.current && setPaso('tarde')
      setPaso('listo')
      await alCambiar()
    } catch {
      setPaso('tarde')
    }
  }
  return { paso, segundos, probar, cancelar: () => setPaso('no') }
}

const Copiable: React.FC<{ rotulo: string; valor: string }> = ({ rotulo, valor }) => {
  const c = useColores()
  const t = useT()
  const [copiado, setCopiado] = useState(false)
  return (
    <View style={{ gap: 6 }}>
      <View style={{ backgroundColor: c.hundido, borderRadius: RADIO.control, padding: 10 }}>
        <Texto tam={13} color={c.tinta2} selectable numberOfLines={2}>
          {valor}
        </Texto>
      </View>
      <Boton
        texto={copiado ? `✓ ${t('comun.copiado', 'Copiado')}` : rotulo}
        clase={copiado ? 'normal' : 'principal'}
        alTocar={() => void copiar(valor).then(setCopiado)}
      />
    </View>
  )
}

/** Un toque en pantalla del iPhone, dibujado como pastilla: así se reconoce lo que hay que buscar. */
const Toque: React.FC<{ texto: string; fuerte?: boolean }> = ({ texto, fuerte }) => {
  const c = useColores()
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: RADIO.pastilla,
        overflow: 'hidden',
        backgroundColor: fuerte ? 'transparent' : c.hundido,
        borderWidth: fuerte ? 0 : 1,
        borderColor: c.linea,
      }}
    >
      {fuerte && <Degradado colores={c.degradado} radio={RADIO.pastilla} />}
      <Texto tam={14} peso="fuerte" color={fuerte ? c.sobreAccion : c.tinta}>
        {texto}
      </Texto>
    </View>
  )
}

/** Paso numerado con una línea que lo une al siguiente, como las guías de configuración de las apps grandes. */
const PasoGuia: React.FC<React.PropsWithChildren<{ n: number; titulo: string; ultimo?: boolean }>> = ({
  n,
  titulo,
  ultimo,
  children,
}) => {
  const c = useColores()
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <View style={{ alignItems: 'center', width: 30 }}>
        <View
          style={{
            width: 30,
            height: 30,
            borderRadius: 15,
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Degradado colores={c.degradado} radio={15} />
          <Texto tam={15} peso="cifra" color={c.sobreAccion}>
            {String(n)}
          </Texto>
        </View>
        {!ultimo && <View style={{ flex: 1, width: 2, backgroundColor: c.linea, marginVertical: 4 }} />}
      </View>
      <View style={{ flex: 1, gap: 8, paddingBottom: ultimo ? 0 : 16 }}>
        <Texto peso="fuerte">{titulo}</Texto>
        {children}
      </View>
    </View>
  )
}

const Flecha = () => {
  const c = useColores()
  return (
    <Texto tam={14} color={c.tinta2}>
      ↓
    </Texto>
  )
}

/** Cómo se arma la automatización de un evento (empieza o termina): los mismos pasos, cambia la palabra y el enlace. */
const Automatizacion: React.FC<{ cuando: string; enlace?: string; rotuloCopiar: string }> = ({
  cuando,
  enlace,
  rotuloCopiar,
}) => {
  const t = useT()
  const c = useColores()
  return (
    <View style={{ gap: 6 }}>
      <Toque texto={t('reloj.g_auto', 'Automatización  ›  +  ›  Nueva automatización')} />
      <Flecha />
      <Toque texto={t('reloj.g_watch', 'Entreno del Apple Watch')} />
      <Flecha />
      <Toque texto={cuando} fuerte />
      <Texto tam={13} color={c.tinta2}>
        {t(
          'reloj.g_tipos',
          'En "Entreno" elige Caminata en interior y Carrera en interior. Marca "Ejecutar inmediatamente" y apaga "Notificar al ejecutar".',
        )}
      </Texto>
      <Flecha />
      <Toque texto={t('reloj.g_vacia', 'Nueva automatización en blanco')} />
      <Flecha />
      <Toque texto={t('reloj.g_url', 'Añadir acción: Obtener contenido de URL')} />
      <Texto tam={13} color={c.tinta2}>
        {t('reloj.g_pegar', 'Toca "URL" dentro de la acción y pega este enlace. No cambies nada más.')}
      </Texto>
      {enlace ? (
        <Copiable rotulo={rotuloCopiar} valor={enlace} />
      ) : (
        <Texto tam={13} color={c.aviso}>
          {t('reloj.sin_enlace', 'Crea tus enlaces arriba para poder copiarlo.')}
        </Texto>
      )}
    </View>
  )
}

const EstadoVivo: React.FC<{ paso: Paso; segundos: number }> = ({ paso, segundos }) => {
  const t = useT()
  const c = useColores()
  const fila = (hecho: boolean, activo: boolean, texto: string) => (
    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
      <View
        style={{
          width: 26,
          height: 26,
          borderRadius: 13,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: hecho ? c.recuperar : activo ? c.accion : c.hundido,
        }}
      >
        <Texto tam={14} peso="fuerte" color={hecho || activo ? c.sobreAccion : c.tinta2}>
          {hecho ? '✓' : activo ? '…' : '·'}
        </Texto>
      </View>
      <Texto peso={activo ? 'fuerte' : undefined} color={hecho || activo ? c.tinta : c.tinta2} style={{ flex: 1 }}>
        {texto}
      </Texto>
    </View>
  )
  return (
    <View style={{ gap: 10 }} accessibilityLiveRegion="polite">
      {fila(
        paso === 'fin' || paso === 'listo',
        paso === 'inicio',
        t('reloj.v_inicio', 'Empieza "Caminata en interior" en tu reloj'),
      )}
      {fila(
        paso === 'listo',
        paso === 'fin',
        t('reloj.v_fin', 'Ahora termínalo en el reloj (desliza y toca Finalizar)'),
      )}
      {(paso === 'inicio' || paso === 'fin') && (
        <Texto tam={13} color={c.tinta2} role="status">
          {t('reloj.v_esperando', 'Esperando a tu reloj… {s} s', { s: segundos })}
        </Texto>
      )}
      {paso === 'listo' && (
        <Texto peso="fuerte" color={c.recuperar} role="status">
          {t('reloj.v_listo', '¡Funciona! Desde ahora, empezar en el reloj arranca la cinta y terminar la para.')}
        </Texto>
      )}
      {paso === 'tarde' && (
        <Texto color={c.aviso} role="status">
          {t(
            'reloj.v_tarde',
            'No llegó el aviso. Revisa que Tailscale esté encendido en el iPhone, que la automatización diga "Ejecutar inmediatamente" y que el enlace sea el de este paso.',
          )}
        </Texto>
      )}
    </View>
  )
}

export const Reloj: React.FC<Volver> = ({ volver }) => {
  const { api } = useCuenta()
  const t = useT()
  const c = useColores()
  const { dato, poner, recargar, error } = useDatos('reloj', (a) => a.reloj())
  /* El enlace solo sale al vincular: el servidor guarda su huella, no el enlace. */
  const [nuevo, setNuevo] = useState<Estado | null>(null)
  const [falla, setFalla] = useState<string | null>(null)
  const [avanzado, setAvanzado] = useState(false)
  const [renovar, setRenovar] = useState(false)
  const { prueba, comprobar } = useComprobar(recargar)
  const vivo = useEnVivo(recargar)
  const vincular = () => {
    setFalla(null)
    setRenovar(false)
    api?.vincularReloj().then(
      (x) => {
        setNuevo(x)
        poner({ ...x, enlace: null })
      },
      (e: unknown) => setFalla(e instanceof Error ? e.message : 'Algo falló'),
    )
  }
  const textoPrueba = {
    no: null,
    esperando: t('reloj.esperando', 'Aviso enviado. Esperando a tu reloj…'),
    bien: t('reloj.bien', 'Listo: tu reloj contestó. Desde ahora empieza solo.'),
    solo_aviso: t('reloj.solo_aviso', 'El aviso salió, pero el reloj no contestó. Revisa el paso 2.'),
    sin_aviso: t('reloj.sin_aviso', 'El aviso no salió. Revisa la conexión y prueba otra vez.'),
  }[prueba]
  const enlace = nuevo?.enlace
  const funciona = !!dato?.ultimoArranque && !!dato?.ultimoFin
  return (
    <Pagina titulo={t('perfil.reloj', 'Mi reloj y mis avisos')} alVolver={volver}>
      <Aviso texto={falla ?? error} />
      <Panel destacado>
        <Texto tam={22} peso="cifra">
          {t('reloj.titulo', 'Empieza en tu Apple Watch y la cinta arranca sola')}
        </Texto>
        <Texto color={c.tinta2}>
          {t(
            'reloj.que2',
            'Tu reloj graba pulso, calorías y anillos como siempre. Al empezar "Caminata en interior", el iPhone avisa a la casa y la tablet arranca la cinta con tu plan; al terminar en el reloj, la cinta para y el entreno se guarda.',
          )}
        </Texto>
        {dato?.vinculado && (
          <Texto tam={14} color={funciona ? c.recuperar : c.tinta2}>
            {funciona
              ? t('reloj.ya', '✓ Tu reloj ya avisó: último inicio {d}, {h}', {
                  d: aDia(dato.ultimoArranque!),
                  h: aHora(dato.ultimoArranque!),
                })
              : t('reloj.falta', 'Aún no llega ningún aviso de tu reloj.')}
          </Texto>
        )}
      </Panel>
      <Panel titulo={t('reloj.h_1', 'Prepara')}>
        <PasoGuia n={1} titulo={t('reloj.p_enlaces', 'Crea tus enlaces privados')}>
          {!dato?.vinculado ? (
            <Boton
              texto={t('reloj.vincular', 'Vincular mi reloj')}
              clase="principal"
              alto={56}
              inactivo={!dato}
              alTocar={vincular}
            />
          ) : enlace ? (
            <Texto tam={14} color={c.recuperar}>
              {t('reloj.enlaces_listos', '✓ Listos. Cópialos en los pasos 3 y 4. Solo se muestran ahora.')}
            </Texto>
          ) : renovar ? (
            <>
              <Texto tam={14} color={c.aviso}>
                {t(
                  'reloj.renovar_ojo',
                  'Los enlaces viejos dejan de funcionar: tendrás que pegar los nuevos en tus automatizaciones.',
                )}
              </Texto>
              <Boton texto={t('reloj.renovar_si', 'Sí, crear enlaces nuevos')} clase="principal" alTocar={vincular} />
              <Boton texto={t('comun.cancelar', 'Cancelar')} clase="plano" alTocar={() => setRenovar(false)} />
            </>
          ) : (
            <>
              <Texto tam={14} color={c.tinta2}>
                {t(
                  'reloj.enlaces_ocultos',
                  'Por seguridad, los enlaces solo se ven al crearlos. Si ya los pegaste, sigue al paso 5.',
                )}
              </Texto>
              <Boton
                texto={t('reloj.renovar', 'Crear enlaces nuevos')}
                clase="plano"
                alTocar={() => setRenovar(true)}
              />
            </>
          )}
        </PasoGuia>
        <PasoGuia n={2} titulo={t('reloj.p_tailscale', 'Tailscale encendido en el iPhone')}>
          <Texto tam={14} color={c.tinta2}>
            {t(
              'reloj.tailscale',
              'Es la misma conexión con la que abres esta app. En la app de Tailscale activa "VPN On Demand" para que el aviso salga aunque el iPhone esté bloqueado.',
            )}
          </Texto>
        </PasoGuia>
        <PasoGuia n={3} titulo={t('reloj.p_empieza', 'En la app Atajos: cuando EMPIEZA un entreno')}>
          <Automatizacion
            cuando={t('reloj.g_empieza', 'Cuando: Empieza')}
            enlace={enlace ? `${enlace}/inicio` : undefined}
            rotuloCopiar={t('reloj.copiar_inicio', 'Copiar enlace de INICIO')}
          />
          <Boton texto={t('reloj.abrir_atajos', 'Abrir Atajos')} alTocar={() => void Linking.openURL('shortcuts://')} />
        </PasoGuia>
        <PasoGuia n={4} titulo={t('reloj.p_termina', 'Otra automatización: cuando TERMINA')}>
          <Automatizacion
            cuando={t('reloj.g_termina', 'Cuando: Termina')}
            enlace={enlace ? `${enlace}/fin` : undefined}
            rotuloCopiar={t('reloj.copiar_fin', 'Copiar enlace de FIN')}
          />
        </PasoGuia>
        <PasoGuia n={5} titulo={t('reloj.p_probar', 'Pruébalo con tu reloj')} ultimo>
          {vivo.paso === 'no' || vivo.paso === 'listo' || vivo.paso === 'tarde' ? (
            <>
              {vivo.paso !== 'no' && <EstadoVivo paso={vivo.paso} segundos={vivo.segundos} />}
              <Boton
                texto={t('reloj.probar_reloj', 'Probar con mi reloj')}
                clase="principal"
                alto={56}
                inactivo={!dato?.vinculado}
                alTocar={() => void vivo.probar()}
              />
            </>
          ) : (
            <EstadoVivo paso={vivo.paso} segundos={vivo.segundos} />
          )}
        </PasoGuia>
      </Panel>
      <Panel>
        <Texto peso="fuerte">{t('reloj.uso', 'Cómo se usa cada día')}</Texto>
        <Texto tam={14} color={c.tinta2}>
          {t(
            'reloj.uso_texto',
            '1. Abre la app en la tablet o el iPhone y conecta la cinta. 2. Súbete y empieza "Caminata en interior" en el reloj: la cinta arranca a los pocos segundos con el plan de Hoy. 3. Termina en el reloj: la cinta para y se guarda.',
          )}
        </Texto>
      </Panel>
      {dato?.vinculado && (
        <Panel>
          {!avanzado ? (
            <Boton
              texto={t('reloj.ver_avanzado', 'Avanzado: que la tablet arranque el reloj')}
              clase="plano"
              alTocar={() => setAvanzado(true)}
            />
          ) : (
            <>
              <Texto peso="fuerte">{t('reloj.avanzado', 'Al revés: la tablet arranca el reloj')}</Texto>
              <Texto tam={14} color={c.tinta2}>
                {t(
                  'reloj.paso1_texto',
                  'Necesita iOS 27: instala la app gratuita ntfy, suscríbete a tu canal y crea una automatización "Al recibir una notificación" de ntfy con el texto MWAS-CAMINAR que inicie el entreno. Es experimental.',
                )}
              </Texto>
              {dato.tema && <Copiable rotulo={t('reloj.copiar_canal', 'Copiar mi canal')} valor={dato.tema} />}
              {dato.atajoUrl && (
                <Boton
                  texto={t('reloj.atajo', 'Añadir el Atajo')}
                  alTocar={() => void Linking.openURL(dato.atajoUrl ?? '')}
                />
              )}
              <Boton
                texto={t('reloj.probar', 'Probar ahora')}
                inactivo={prueba === 'esperando'}
                alTocar={() => void comprobar()}
              />
              {textoPrueba && <Texto role="status">{textoPrueba}</Texto>}
            </>
          )}
        </Panel>
      )}
      {dato?.vinculado && (
        <Boton
          texto={t('reloj.desvincular', 'Desvincular')}
          clase="plano"
          alTocar={() => {
            setNuevo(null)
            void api?.desvincularReloj().then(recargar, (e: unknown) => setFalla(String(e)))
          }}
        />
      )}
    </Pagina>
  )
}
