import React, { useEffect, useState } from 'react'

import { Boton } from '@componentes/Boton'
import { Aviso, Campo, Contador, Opciones, Pagina, Panel } from '@componentes/Panel'
import { Texto } from '@componentes/Texto'
import { useCuenta } from '@contextos/Cuenta'
import { useT } from '@contextos/Idioma'
import { useAccion } from '@hooks/useAccion'
import { useDatos } from '@hooks/useDatos'
import type { Recordatorio } from '@servicios/casa'
import { vibrar } from '@utils/dispositivo'

import type { Volver } from './CintaYPulso'

const NUEVO: Recordatorio = {
  activo: true,
  dias: [1, 3, 5],
  hora: '19:30',
  que: 'Tu caminata de hoy',
  planB: '10 minutos',
}

export const Recordar: React.FC<Volver> = ({ volver }) => {
  const { api } = useCuenta()
  const t = useT()
  const { dato, poner, error } = useDatos('recordatorio', (a) => a.recordatorio())
  const { dato: reloj } = useDatos('reloj', (a) => a.reloj())
  const [r, setR] = useState<Recordatorio>(NUEVO)
  const [guardado, setGuardado] = useState(false)
  const { hacer, ocupado, falla } = useAccion()
  useEffect(() => {
    if (dato) setR(dato)
  }, [dato])
  const [hora, minuto] = r.hora.split(':').map(Number)
  const ponerHora = (h: number, m: number) =>
    setR({ ...r, hora: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}` })
  const letras = t('semana.letras', 'L M X J V S D').split(' ')
  const guardar = () => {
    setGuardado(false)
    const { apagadoSolo: _, ...enviar } = r
    void hacer(async () => {
      if (!api) return
      poner(await api.guardarRecordatorio(enviar))
      vibrar()
      setGuardado(true)
    })
  }
  return (
    <Pagina titulo={t('perfil.recordatorio', 'Recordatorio')} alVolver={volver}>
      {reloj?.vinculado === false && (
        <Aviso texto={t('recordar.falta', 'Para recibirlo, primero activa los avisos en «Mi reloj y mis avisos».')} />
      )}
      {dato?.apagadoSolo && (
        <Aviso texto={t('recordar.apagado', 'Lo apagamos porque 4 avisos no te sirvieron. ¿Probamos otra hora?')} />
      )}
      <Panel>
        <Texto>
          {t(
            'recordar.texto',
            'Un solo aviso, los días que elijas. Calla si ya entrenaste, si cumpliste la semana o si estás en pausa.',
          )}
        </Texto>
        <Opciones
          rotulo={t('recordar.dias', 'Días')}
          valor={r.dias}
          opciones={letras.map((l, n) => [n + 1, l] as const)}
          alElegir={(d) =>
            setR({ ...r, dias: r.dias.includes(d) ? r.dias.filter((x) => x !== d) : [...r.dias, d].sort() })
          }
        />
        <Contador
          rotulo={t('recordar.hora', 'Hora')}
          valor={hora}
          unidad="h"
          min={0}
          max={23}
          alCambiar={(h) => ponerHora(h, minuto)}
        />
        <Contador
          rotulo={t('recordar.minutos', 'Minutos')}
          valor={minuto}
          unidad=""
          min={0}
          max={59}
          paso={15}
          alCambiar={(m) => ponerHora(hora, m)}
        />
        <Campo
          rotulo={t('recordar.que', 'Qué decir')}
          value={r.que}
          onChangeText={(que) => setR({ ...r, que })}
          maxLength={80}
        />
        <Campo
          rotulo={t('recordar.plan_b', 'Plan B para un mal día')}
          value={r.planB}
          onChangeText={(planB) => setR({ ...r, planB })}
          maxLength={80}
        />
        <Opciones
          valor={r.activo}
          opciones={[
            [true, t('comun.encendido', 'Encendido')],
            [false, t('comun.apagado', 'Apagado')],
          ]}
          alElegir={(activo) => setR({ ...r, activo })}
        />
        <Boton
          texto={t('comun.guardar', 'Guardar')}
          clase="principal"
          inactivo={ocupado || !r.dias.length || !r.que.trim() || !r.planB.trim()}
          alTocar={guardar}
        />
        <Aviso tipo="error" texto={falla ?? error} />
        <Aviso tipo="exito" texto={guardado ? t('comun.guardado', 'Guardado') : null} />
      </Panel>
    </Pagina>
  )
}
