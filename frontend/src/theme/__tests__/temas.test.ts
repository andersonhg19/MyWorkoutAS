import { COLORES, TEMAS, esTema } from '../index'

const luz = (hex: string) => {
  const [r, g, b] = [1, 3, 5]
    .map((n) => parseInt(hex.slice(n, n + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contraste = (a: string, b: string) => {
  const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m)
  return (x + 0.05) / (y + 0.05)
}

/* La app se lee en movimiento y a un metro: ningún color elegido puede bajar de 4,5 a 1. */
it.each(TEMAS)('el color %s se lee bien en todas partes', (tema) => {
  const c = COLORES[tema]
  for (const fondo of [c.fondo, c.superficie, c.hundido]) {
    for (const letra of [c.accion, c.tinta, c.tinta2]) expect(contraste(letra, fondo)).toBeGreaterThanOrEqual(4.5)
  }
  for (const boton of [c.accion, ...c.degradado]) expect(contraste(c.sobreAccion, boton)).toBeGreaterThanOrEqual(4.5)
})

it('cada color es distinto, viste a Chadacami y solo valen los de la lista', () => {
  expect(new Set(TEMAS.map((x) => COLORES[x].accion)).size).toBe(TEMAS.length)
  expect(new Set(TEMAS.map((x) => COLORES[x].ropa.tela)).size).toBe(TEMAS.length)
  expect([esTema('rosado'), esTema('gris'), esTema(undefined)]).toEqual([true, false, false])
})
