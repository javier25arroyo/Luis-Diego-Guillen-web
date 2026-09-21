import { afterEach, describe, expect, it, vi } from 'vitest'

// Vitest no procesa .mdx; el adaptador MDX real no es lo que se prueba aqui.
vi.mock('./adapters/mdx', () => ({ MdxAdapter: class {} }))

// Regresion real: con VITE_CMS=wordpress y el CPT `resena` vacio, /resenas
// quedaba en "Aun no hay resenas" en produccion. URL vacia = el adaptador
// WordPress devuelve [] sin red, igual que un CMS sin contenido cargado.
afterEach(() => vi.unstubAllEnvs())

describe('repository con WordPress vacio', () => {
  it('muestra las resenas reales de las obras permanentes y no las ficticias', async () => {
    vi.stubEnv('VITE_CMS', 'wordpress')
    vi.stubEnv('VITE_WORDPRESS_API_URL', '')
    vi.resetModules()
    const { repository } = await import('./index')
    const reviews = await repository.getReviews()
    expect(reviews.map((r) => r.id)).toEqual(['r7', 'r5', 'r6'])
    expect(reviews.every((r) => r.url !== '#')).toBe(true)
  })
})
