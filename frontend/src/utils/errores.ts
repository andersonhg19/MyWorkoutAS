/** El texto de un error para mostrarlo: el del servidor si lo trae, si no uno amable. */
export const mensajeDe = (e: unknown, porDefecto = 'Algo falló'): string =>
  e instanceof Error && e.message ? e.message : porDefecto
