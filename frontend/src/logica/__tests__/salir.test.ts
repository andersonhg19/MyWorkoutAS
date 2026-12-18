import AsyncStorage from '@react-native-async-storage/async-storage'

import { olvidarCopias } from '../almacen'

it('al salir se borran las copias de datos de esa cuenta, no lo pendiente ni las de otra', async () => {
  const memoria = new Map<string, string>([
    ['mwas.cache.7.perfil', '{}'],
    ['mwas.cache.7.ciclo', '{}'],
    ['mwas.cache.7.medidas', '{}'],
    ['mwas.cache.7.plan', '{}'],
    ['mwas.cache.8.perfil', '{}'],
    ['mwas.sesiones', '[]'],
  ])
  jest.mocked(AsyncStorage.getAllKeys).mockImplementation(async () => [...memoria.keys()])
  jest.mocked(AsyncStorage.removeItem).mockImplementation(async (k) => void memoria.delete(k))
  await olvidarCopias(7)
  expect([...memoria.keys()].sort()).toEqual(['mwas.cache.7.plan', 'mwas.cache.8.perfil', 'mwas.sesiones'])
})
