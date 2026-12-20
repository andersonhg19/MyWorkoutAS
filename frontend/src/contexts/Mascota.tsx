import { createContext, useContext } from 'react'

/** La persona puede callar a Chadacami en Perfil: sin figura, solo sus mensajes cuando hacen falta. */
const Contexto = createContext(false)
export const MascotaCallada = Contexto.Provider
export const useMascotaCallada = () => useContext(Contexto)
