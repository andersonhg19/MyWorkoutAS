import React from 'react'

import { Pressable, View } from 'react-native'

import { Degradado } from '@componentes/Degradado'
import { Icono } from '@componentes/Icono'
import { Mascota } from '@componentes/Mascota'
import { Aviso, Pagina } from '@componentes/Panel'
import { Texto } from '@componentes/Texto'
import { useCuenta } from '@contextos/Cuenta'
import { useT } from '@contextos/Idioma'
import { useCambioPerfil } from '@hooks/useAccion'
import { COLORES, ProveedorColores, RADIO, TEMAS, Tema, esTema, useColores } from '@tema'

import type { Comun } from '../comun'

export const useNombreDeTema = () => {
  const t = useT()
  return (x: unknown): string =>
    ({
      lima: t('colores.lima', 'Verde lima'),
      azul: t('colores.azul', 'Azul'),
      morado: t('colores.morado', 'Morado'),
      rojo: t('colores.rojo', 'Rojo'),
      rosado: t('colores.rosado', 'Rosado'),
    })[esTema(x) ? x : 'lima']
}

/** Cada muestra se ve con sus propios colores: se elige mirando, no leyendo. */
const Muestra: React.FC<{ nombre: string; si: boolean; alTocar: () => void }> = ({ nombre, si, alTocar }) => {
  const c = useColores()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={nombre}
      accessibilityState={{ selected: si }}
      onPress={alTocar}
      style={({ pressed }) => ({
        flexGrow: 1,
        flexBasis: 140,
        padding: 14,
        gap: 10,
        alignItems: 'center',
        backgroundColor: c.superficie,
        borderRadius: RADIO.panel,
        borderWidth: 2,
        borderColor: si ? c.accion : c.borde,
        transform: [{ scale: pressed ? 0.97 : 1 }],
      })}
    >
      <Mascota pose="hola" tam={84} quieto />
      <View style={{ height: 14, alignSelf: 'stretch', borderRadius: 7, overflow: 'hidden' }}>
        <Degradado colores={c.degradado} radio={7} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {si && <Icono nombre="check" color={c.accion} tam={20} />}
        <Texto peso="fuerte" color={si ? c.accion : c.tinta}>
          {nombre}
        </Texto>
      </View>
    </Pressable>
  )
}

export const PantallaColores: React.FC<Comun & { volver: { texto: string; ir: () => void } }> = ({
  ajustes,
  alAjustar,
  volver,
}) => {
  const t = useT()
  const { perfil } = useCuenta()
  const { cambiar, error } = useCambioPerfil()
  const nombre = useNombreDeTema()
  const puesto = perfil ? perfil.entreno.tema : ajustes.tema
  const actual: Tema = esTema(puesto) ? puesto : 'lima'
  return (
    <Pagina titulo={t('colores.titulo', 'Mis colores')} alVolver={volver}>
      <Aviso tipo="error" texto={error} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {TEMAS.map((x) => (
          <ProveedorColores key={x} value={COLORES[x]}>
            <Muestra
              nombre={nombre(x)}
              si={x === actual}
              alTocar={() => {
                alAjustar({ tema: x })
                if (perfil) void cambiar({ entreno: { tema: x } })
              }}
            />
          </ProveedorColores>
        ))}
      </View>
    </Pagina>
  )
}
