/** Nombre y texto de cualquier error: Bluefy a veces no lanza un Error de verdad. */
export const textoDeError = (e: unknown): string => {
  if (typeof e === 'string') return e
  const x = e as { name?: unknown; message?: unknown } | null
  const nombre = typeof x?.name === 'string' ? x.name : ''
  const texto = typeof x?.message === 'string' ? x.message : ''
  return [nombre, texto].filter(Boolean).join(': ') || String(e)
}
