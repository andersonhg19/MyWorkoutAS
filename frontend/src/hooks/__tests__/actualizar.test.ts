import { paqueteDe } from '../useActualizar'

describe('versión nueva de la web', () => {
  it('reconoce el paquete en la página', () => {
    const html = '<script src="/_expo/static/js/web/index-392fcddbf4dbb0382c5eec62825276e2.js" defer></script>'
    expect(paqueteDe(html)).toBe('_expo/static/js/web/index-392fcddbf4dbb0382c5eec62825276e2.js')
    expect(paqueteDe('<html></html>')).toBeNull()
  })
})
