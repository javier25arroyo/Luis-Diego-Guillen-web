import { describe, expect, it } from 'vitest'
import { localImage } from './local-images'

describe('localImage', () => {
  it('resuelve una ruta pública a su copia en src/assets/images', () => {
    expect(localImage('/images/autor.webp')).toBeDefined()
  })

  // Una imagen subida a WordPress puede llamarse igual que una local (p. ej. "autor.webp"):
  // una URL absoluta nunca debe resolverse a la copia local por coincidir el nombre.
  it('ignora URLs absolutas aunque el nombre de archivo coincida con uno local', () => {
    expect(localImage('https://cms.example.com/wp-content/uploads/2026/09/autor.webp')).toBeUndefined()
  })

  it('devuelve undefined sin ruta o si no hay copia local', () => {
    expect(localImage(undefined)).toBeUndefined()
    expect(localImage('/images/no-existe.webp')).toBeUndefined()
  })
})
