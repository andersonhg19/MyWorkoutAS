import React, { useMemo, useState } from 'react'

import { ScrollView, View } from 'react-native'

import { Cinta, LIMITES_PRUDENTES, hayBluetooth } from '@cinta'
import { Boton } from '@componentes/Boton'
import { Silueta, escalonesDe } from '@componentes/Silueta'
import { Texto } from '@componentes/Texto'
import type { Ajustes, SesionGuardada } from '@logica/almacen'
import { ENTRENOS } from '@logica/entrenos'
import { aKm, aReloj } from '@logica/formato'
import { Entreno, aplanar, duracionDe } from '@sesion'
import { RADIO, useColores } from '@tema'

const LIMITES_VISTA = { ...LIMITES_PRUDENTES, velMax: 14, inclMax: 15, admiteInclinacion: true }
const PROTOCOLOS = { auto: 'Automático', ftms: 'FTMS', fitshow: 'FitShow' } as const

interface Props {
  cinta: Cinta | null
  conectando: boolean
  error: string | null
  ajustes: Ajustes
  sesiones: SesionGuardada[]
  diagnostico: string[]
  alConectar: (prueba: boolean) => void
  alDesconectar: () => void
  alElegir: (e: Entreno | null) => void
  alAjustar: (a: Ajustes) => void
}

const Panel: React.FC<React.PropsWithChildren<{ titulo?: string }>> = ({ titulo, children }) => {
  const c = useColores()
  return (
    <View style={{ backgroundColor: c.superficie, borderRadius: RADIO.panel, padding: 20, gap: 14 }}>
      {titulo && (
        <Texto tam={20} peso="fuerte" role="heading">
          {titulo}
        </Texto>
      )}
      {children}
    </View>
  )
}

interface PropsContador {
  rotulo: string
  valor: number
  unidad: string
  min: number
  max: number
  alCambiar: (v: number) => void
}
const Contador: React.FC<PropsContador> = ({ rotulo, valor, unidad, min, max, alCambiar }) => {
  const boton = (texto: string, accion: string, v: number) => (
    <Boton
      texto={texto}
      etiqueta={`${accion} ${rotulo.toLowerCase()}`}
      inactivo={v < min || v > max}
      alTocar={() => alCambiar(v)}
      alto={48}
      style={{ width: 48, paddingHorizontal: 0 }}
    />
  )
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Texto style={{ flex: 1 }}>{rotulo}</Texto>
      {boton('−', 'Bajar', valor - 1)}
      <Texto peso="fuerte" style={{ width: 84, textAlign: 'center' }}>{`${valor} ${unidad}`}</Texto>
      {boton('+', 'Subir', valor + 1)}
    </View>
  )
}

interface PropsFila {
  entreno: Entreno
  cinta: Cinta | null
  ajustes: Ajustes
  alElegir: () => void
}
const FilaEntreno: React.FC<PropsFila> = ({ entreno, cinta, ajustes, alElegir }) => {
  const c = useColores()
  const { tramos, recortado } = useMemo(
    () => aplanar(entreno, cinta?.limites ?? LIMITES_VISTA, ajustes),
    [entreno, cinta, ajustes],
  )
  const escalones = useMemo(() => escalonesDe(tramos), [tramos])
  const velMax = Math.max(...tramos.map((t) => t.velocidad))
  const inclMax = Math.max(...tramos.map((t) => t.inclinacion))
  return (
    <View style={{ gap: 10, paddingVertical: 6 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
        <Texto tam={18} peso="fuerte" style={{ flexShrink: 1 }}>
          {entreno.name}
        </Texto>
        <Texto color={c.tinta2}>{`${Math.round(duracionDe(tramos) / 60)} min`}</Texto>
      </View>
      <Silueta escalones={escalones} total={duracionDe(tramos)} alto={44} descripcion={`Perfil de ${entreno.name}`} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <Texto tam={15} color={c.tinta2} style={{ flexShrink: 1 }}>
          {`Hasta ${velMax.toFixed(1)} km/h y ${inclMax} %${recortado ? '. Ajustado a tus límites' : ''}`}
        </Texto>
        {cinta && <Boton texto="Elegir" etiqueta={`Elegir ${entreno.name}`} alTocar={alElegir} />}
      </View>
    </View>
  )
}

export const Hoy: React.FC<Props> = (p) => {
  const c = useColores()
  const { cinta, ajustes } = p
  const [tecnico, setTecnico] = useState(false)
  const cambiar = (x: Partial<Ajustes>) => p.alAjustar({ ...ajustes, ...x })
  const lim = cinta?.limites

  return (
    <ScrollView
      style={{ backgroundColor: c.fondo }}
      contentContainerStyle={{ padding: 16, gap: 16, width: '100%', maxWidth: 720, alignSelf: 'center' }}
    >
      <Texto tam={32} peso="fuerte" role="heading">
        MyWorkoutAS
      </Texto>

      <Panel titulo={cinta ? `${cinta.nombre} conectada` : undefined}>
        {cinta ? (
          <>
            {!cinta.controlable && (
              <Texto color={c.aviso}>Esta cinta solo deja leer. Maneja la velocidad desde la máquina.</Texto>
            )}
            <Boton texto="Entreno libre" clase="principal" alto={60} alTocar={() => p.alElegir(null)} />
            <Boton texto="Desconectar" clase="plano" alTocar={p.alDesconectar} />
          </>
        ) : (
          <>
            <Texto>Enciende la cinta, pon la llave de seguridad y cierra FitShow y StrideFree.</Texto>
            {hayBluetooth() ? (
              <Boton
                texto={p.conectando ? 'Conectando…' : 'Conectar cinta'}
                clase="principal"
                alto={60}
                inactivo={p.conectando}
                alTocar={() => p.alConectar(false)}
              />
            ) : (
              <Texto color={c.aviso}>
                Este navegador no puede manejar la cinta. En iPhone, ábrela en Bluefy; en Android, en Chrome.
              </Texto>
            )}
            <Boton texto="Probar sin cinta" clase="plano" inactivo={p.conectando} alTocar={() => p.alConectar(true)} />
          </>
        )}
        {p.error && (
          <Texto role="alert" color={c.aviso}>
            {p.error}
          </Texto>
        )}
      </Panel>

      <Panel titulo="Entrenos para empezar">
        {ENTRENOS.map((e) => (
          <FilaEntreno key={e.id} entreno={e} cinta={cinta} ajustes={ajustes} alElegir={() => p.alElegir(e)} />
        ))}
      </Panel>

      <Panel titulo="Tus límites">
        <Contador
          rotulo="Peso"
          valor={ajustes.pesoKg}
          unidad="kg"
          min={30}
          max={200}
          alCambiar={(pesoKg) => cambiar({ pesoKg })}
        />
        <Contador
          rotulo="Velocidad máxima"
          valor={ajustes.velMax}
          unidad="km/h"
          min={2}
          max={18}
          alCambiar={(velMax) => cambiar({ velMax })}
        />
        <Contador
          rotulo="Inclinación máxima"
          valor={ajustes.inclMax}
          unidad="%"
          min={0}
          max={15}
          alCambiar={(inclMax) => cambiar({ inclMax })}
        />
        <Boton
          texto={ajustes.voz ? 'Voz encendida' : 'Voz apagada'}
          elegido={ajustes.voz}
          alTocar={() => cambiar({ voz: !ajustes.voz })}
        />
      </Panel>

      <Panel titulo="Últimos recorridos">
        {p.sesiones.length === 0 && <Texto color={c.tinta2}>Aquí quedarán tus recorridos.</Texto>}
        {p.sesiones.slice(0, 5).map((s) => (
          <View key={s.id} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
            <Texto style={{ flexShrink: 1 }} numberOfLines={1}>
              {s.nombre}
            </Texto>
            <Texto color={c.tinta2}>{`${aReloj(s.segundos)}, ${aKm(s.distanciaM)} km`}</Texto>
          </View>
        ))}
      </Panel>

      <Boton
        texto={tecnico ? 'Ocultar detalles técnicos' : 'Detalles técnicos'}
        clase="plano"
        alTocar={() => setTecnico(!tecnico)}
      />
      {tecnico && (
        <Panel titulo="Idioma de la cinta">
          <Texto>Cámbialo solo si no obedece, y vuelve a conectar después.</Texto>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {(['auto', 'ftms', 'fitshow'] as const).map((x) => (
              <Boton
                key={x}
                texto={PROTOCOLOS[x]}
                elegido={ajustes.protocolo === x}
                alTocar={() => cambiar({ protocolo: x })}
              />
            ))}
          </View>
          {cinta && lim && (
            <Texto tam={15} color={c.tinta2} selectable>
              {`En uso: ${PROTOCOLOS[cinta.protocolo]}. Límites ${lim.confirmados ? 'informados por la cinta' : 'supuestos'}: ${lim.velMin} a ${lim.velMax} km/h, ${lim.inclMin} a ${lim.inclMax} %.`}
            </Texto>
          )}
          <Texto tam={14} color={c.tinta2} selectable>
            {p.diagnostico.length ? p.diagnostico.join('\n') : 'Sin avisos'}
          </Texto>
        </Panel>
      )}
    </ScrollView>
  )
}
