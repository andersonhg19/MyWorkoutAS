import React, { useState } from 'react'

import { Acordeon } from '@componentes/Acordeon'
import { Boton } from '@componentes/Boton'
import { Confirmar } from '@componentes/Confirmar'
import { Aviso, Campo, Pagina, Panel } from '@componentes/Panel'
import { Texto } from '@componentes/Texto'
import { useCuenta } from '@contextos/Cuenta'
import { useT } from '@contextos/Idioma'
import { useAccion } from '@hooks/useAccion'
import { aFecha } from '@logica/formato'
import type { Api } from '@servicios/casa'
import { useColores } from '@tema'
import { descargar } from '@utils/dispositivo'

import type { Volver } from './CintaYPulso'

interface FilaFoto {
  id: string
  [k: string]: unknown
}

/** Todo lo de la persona en un solo objeto. Las fotos van una por una: juntas no cabrían en una respuesta. */
export const juntarDatos = async (api: Api): Promise<Record<string, unknown>> => {
  const todo = await api.exportarCuenta()
  const fotos: FilaFoto[] = []
  for (const f of (todo.fotos as FilaFoto[] | undefined) ?? []) {
    const x = await api.foto(f.id)
    fotos.push({ ...f, imagen: `data:${x.tipo};base64,${x.datos}` })
  }
  return { ...todo, fotos }
}

/** Lo que la app guarda es de la persona: se lo puede llevar, cerrar en todas partes o borrar del todo. */
export const MiCuenta: React.FC<Volver> = ({ volver }) => {
  const { api, salirDeTodo, borrarCuenta } = useCuenta()
  const t = useT()
  const c = useColores()
  const [clave, setClave] = useState('')
  const [hecho, setHecho] = useState<string | null>(null)
  const { hacer, ocupado, falla } = useAccion()
  const [bajando, setBajando] = useState(false)
  if (!api) return null
  const bajar = async () => {
    setHecho(null)
    setBajando(true)
    await hacer(async () => {
      const texto = JSON.stringify(await juntarDatos(api), null, 2)
      if (!descargar(`myworkoutas-${aFecha()}.json`, texto))
        throw new Error(t('cuenta.no_bajo', 'Este navegador no deja guardar archivos. Prueba en Chrome.'))
      setHecho(t('cuenta.bajo', 'Listo: el archivo quedó en tus descargas.'))
    })
    setBajando(false)
  }
  return (
    <Pagina titulo={t('cuenta.titulo', 'Mi cuenta')} alVolver={volver}>
      <Aviso tipo="error" texto={falla} />
      <Panel titulo={t('cuenta.llevar', 'Llévate tus datos')}>
        <Texto>
          {t(
            'cuenta.llevar_texto',
            'Un archivo con todo lo tuyo: entrenos, medidas, fotos, ayunos, comidas, ciclo y ajustes. Guárdalo en un sitio privado.',
          )}
        </Texto>
        <Boton
          icono="abajo"
          texto={bajando ? t('cuenta.bajando', 'Preparando…') : t('cuenta.descargar', 'Descargar mis datos')}
          inactivo={ocupado}
          alTocar={() => void bajar()}
        />
        <Aviso tipo="exito" texto={hecho} />
      </Panel>
      <Panel titulo={t('cuenta.equipos', 'Mis dispositivos')}>
        <Texto>
          {t(
            'cuenta.equipos_texto',
            '¿Perdiste un teléfono o entraste en uno prestado? Cierra la sesión en todos a la vez. Aquí también tendrás que entrar de nuevo.',
          )}
        </Texto>
        <Confirmar
          clase="normal"
          texto={t('cuenta.cerrar_todo', 'Cerrar sesión en todos')}
          pregunta={t('cuenta.cerrar_seguro', 'Se cierra en todos tus dispositivos, también en este.')}
          confirmar={t('cuenta.si_cerrar', 'Sí, cerrar en todos')}
          inactivo={ocupado}
          alConfirmar={() => void hacer(salirDeTodo)}
        />
      </Panel>
      <Acordeon titulo={t('cuenta.borrar', 'Borrar mi cuenta')} resumen={t('cuenta.borrar_nota', 'Para siempre')}>
        <Texto>
          {t(
            'cuenta.borrar_texto',
            'Se borran tus entrenos, medidas, fotos, ayunos y todo lo demás, aquí y en el servidor. No se puede recuperar. Si quieres conservar algo, descárgalo antes.',
          )}
        </Texto>
        <Campo
          rotulo={t('cuenta.clave', 'Escribe tu clave para confirmar')}
          value={clave}
          onChangeText={setClave}
          secureTextEntry
          autoComplete="current-password"
        />
        <Confirmar
          clase="normal"
          texto={t('cuenta.borrar', 'Borrar mi cuenta')}
          etiqueta={t('cuenta.borrar_boton', 'Borrar mi cuenta ahora')}
          pregunta={t('cuenta.borrar_seguro', 'Última pregunta: ¿borramos todo para siempre?')}
          confirmar={t('cuenta.si_borrar', 'Sí, borrar todo')}
          inactivo={!clave || ocupado}
          alConfirmar={() => void hacer(() => borrarCuenta(clave))}
        />
        <Texto tam="nota" color={c.tinta2}>
          {t(
            'cuenta.respaldo',
            'Si el servidor de la casa tiene copias de respaldo, se borran cuando esas copias caducan.',
          )}
        </Texto>
      </Acordeon>
    </Pagina>
  )
}
