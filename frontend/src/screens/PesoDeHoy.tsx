import React, { useState } from 'react'

import { View } from 'react-native'

import { Boton } from '@componentes/Boton'
import { Aviso, Campo, Fila, Panel } from '@componentes/Panel'
import { useCuenta } from '@contextos/Cuenta'
import { useT } from '@contextos/Idioma'
import { useAccion } from '@hooks/useAccion'
import { useDatos } from '@hooks/useDatos'
import { Unidades, leerNumero, pesoA, pesoDesde, unidadPeso, uno } from '@logica/cuerpo'
import { aFecha } from '@logica/formato'
import { useRecordado } from '@logica/recordar'
import { vibrar } from '@utils/dispositivo'

/** Una vez por semana basta para ver hacia dónde va el peso sin obsesionarse con el de cada día. */
const CADA_DIAS = 7

/** En Hoy, solo cuando ya pasó una semana del último peso: se anota ahí mismo, sin cambiar de pantalla. */
export const PesoDeHoy: React.FC<{ ir: (r: string) => void; unidades?: Unidades }> = ({
  ir,
  unidades: u = 'metrico',
}) => {
  const t = useT()
  const { api, perfil, sincronizar } = useCuenta()
  const { dato, recargar } = useDatos('medidas', (a) => a.medidas())
  const hoy = aFecha()
  const [cerrada, setCerrada] = useRecordado(`hoy.peso.${hoy}`, false)
  const [abierta, setAbierta] = useState(false)
  const [texto, setTexto] = useState('')
  const [hecho, setHecho] = useState(false)
  const { hacer, ocupado, falla } = useAccion()
  /* Quien pidió no ver peso ni calorías no recibe esta pregunta. */
  if (!api || !dato || !perfil || perfil.entreno.cribado?.alimentacion) return null
  if (hecho) return <Aviso tipo="exito" texto={t('peso.hecho', 'Peso anotado. Se ve en Cuerpo.')} />
  const conPeso = dato.filter((m) => m.pesoKg).sort((a, b) => a.fecha.localeCompare(b.fecha))
  const ultimo = conPeso[conPeso.length - 1]
  if (cerrada || !ultimo) return null
  const dias = Math.round((Date.parse(hoy) - Date.parse(ultimo.fecha)) / 864e5)
  if (dias < CADA_DIAS) return null
  const valor = leerNumero(texto)
  return (
    <Panel>
      <Fila
        icono="cuerpo"
        texto={t('peso.pregunta', '¿Te pesaste hoy?')}
        detalle={t('peso.hace', 'El último, hace {n} días', { n: dias })}
        alTocar={() => setAbierta(!abierta)}
      />
      {abierta && (
        <>
          <Campo
            rotulo={t('cuerpo.peso_en', 'Peso ({u})', { u: unidadPeso(u) })}
            value={texto}
            onChangeText={setTexto}
            placeholder={ultimo.pesoKg ? uno(pesoA(ultimo.pesoKg, u)) : undefined}
            keyboardType="decimal-pad"
            maxLength={6}
          />
          <Aviso tipo="error" texto={falla} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Boton
              texto={t('comun.guardar', 'Guardar')}
              style={{ flexGrow: 1 }}
              inactivo={valor === null || ocupado}
              alTocar={() =>
                void hacer(
                  () => api.guardarMedida({ fecha: hoy, pesoKg: pesoDesde(valor ?? 0, u) }),
                  async () => {
                    vibrar()
                    setHecho(true)
                    await recargar()
                    await sincronizar()
                  },
                )
              }
            />
            <Boton texto={t('peso.medidas', 'También medidas')} clase="plano" alTocar={() => ir('cuerpo')} />
          </View>
        </>
      )}
      <Boton texto={t('peso.hoy_no', 'Hoy no')} clase="plano" alto={44} alTocar={() => setCerrada(true)} />
    </Panel>
  )
}
